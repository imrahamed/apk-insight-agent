
import { AgentState } from "../state.js";
import { ReadFileTool } from "../tools/fsTools.js";
import { XMLParser } from "fast-xml-parser";
import { suspiciousPermissions } from "../suspiciousPermissions.js";
import { writeToReportFile } from "../reporting/reporting.js";

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "",
  removeNSPrefix: true,
  allowBooleanAttributes: true,
});

const toArray = <T>(value: T | T[] | undefined): T[] => {
  if (!value) {
    return [];
  }
  return Array.isArray(value) ? value : [value];
};

const isTruthy = (value: unknown) => value === true || value === "true" || value === 1 || value === "1";

const hasDeepLink = (component: Record<string, any>): boolean => {
  return toArray(component["intent-filter"]).some((filter) => {
    const actions = toArray(filter.action).map((action) => action?.name ?? action?.["android:name"]);
    const categories = toArray(filter.category).map((category) => category?.name ?? category?.["android:name"]);
    const dataNodes = toArray(filter.data);

    const hasViewAction = actions.includes("android.intent.action.VIEW");
    const hasBrowsableCategory = categories.includes("android.intent.category.BROWSABLE");
    const hasDataScheme = dataNodes.some((data) => Boolean(data?.scheme ?? data?.host ?? data?.path));

    return hasViewAction && hasBrowsableCategory && hasDataScheme;
  });
};

const analyzeComponents = (
  componentType: string,
  components: Record<string, any>[],
  smsReceiverFiles: string[]
): string[] => {
  const findings: string[] = [];

  for (const component of components) {
    const name = component.name ?? component["android:name"] ?? "(unknown)";
    const intentFilters = toArray(component["intent-filter"]);
    const hasIntentFilter = intentFilters.length > 0;
    const explicitlyExported = isTruthy(
      component.exported ?? component["android:exported"]
    );
    const implicitlyExported =
      !("exported" in component || "android:exported" in component) &&
      hasIntentFilter;
    const deepLink =
      componentType.startsWith("activity") && hasDeepLink(component);

    const reasons: string[] = [];
    if (explicitlyExported) {
      reasons.push("explicitly exported");
    }
    if (implicitlyExported) {
      reasons.push("implicit export via intent filter");
    }
    if (deepLink) {
      reasons.push("handles deep links");
    }
    if (
      componentType === "provider" &&
      (isTruthy(
        component.grantUriPermissions ??
          component["android:grantUriPermissions"]
      ) ||
        component.readPermission ||
        component.writePermission)
    ) {
      reasons.push("grants URI permissions");
    }
    if (componentType === "receiver") {
      const receivesSms = intentFilters.some((filter) => {
        const actions = toArray(filter.action).map(
          (action) => action?.name ?? action?.["android:name"]
        );
        return actions.includes("android.provider.Telephony.SMS_RECEIVED");
      });
      if (receivesSms) {
        reasons.push("receives SMS_RECEIVED broadcast");
        smsReceiverFiles.push(`${name.split(".").pop()}.java`);
      }
    }

    const qualifies = componentType.startsWith("activity")
      ? explicitlyExported || implicitlyExported || deepLink
      : explicitlyExported || implicitlyExported;

    if (componentType === "provider" && !qualifies) {
      // Providers with URI permissions are still interesting when exported status is unclear.
      if (reasons.includes("grants URI permissions")) {
        findings.push(
          `${componentType} ${name} - grants URI permissions without explicit exported flag`
        );
        continue;
      }
    }

    if (qualifies || reasons.includes("receives SMS_RECEIVED broadcast")) {
      if (reasons.length === 0) {
        reasons.push("potentially exported");
      }
      findings.push(`${componentType} ${name} - ${reasons.join(", ")}`);
    }
  }

  return findings;
};

const buildTriageResult = (manifestContent: string) => {
  const parsed = parser.parse(manifestContent);
  const manifestRoot = parsed?.manifest;
  const applicationNode = manifestRoot?.application;

  if (!applicationNode) {
    return {
      highRiskComponents: false,
      analysis: "AndroidManifest.xml does not contain an <application> node or it could not be parsed.",
    };
  }

  const app = Array.isArray(applicationNode) ? applicationNode[0] : applicationNode;
  const packageName = manifestRoot?.package;

  const requestedPermissions = toArray(manifestRoot["uses-permission"]).map(
    (p) => p.name ?? p["android:name"],
  );

  const findings: string[] = [];
  const smsReceiverFiles: string[] = [];

  const matchedPermissions = requestedPermissions.filter((p) =>
    suspiciousPermissions.includes(p)
  );

  if (matchedPermissions.length > 0) {
    findings.push(
      `requests suspicious permissions: ${matchedPermissions.join(", ")}`
    );
  }

  findings.push(
    ...analyzeComponents("activity", toArray(app.activity), smsReceiverFiles),
    ...analyzeComponents(
      "activity-alias",
      toArray(app["activity-alias"]),
      smsReceiverFiles
    ),
    ...analyzeComponents("service", toArray(app.service), smsReceiverFiles),
    ...analyzeComponents("receiver", toArray(app.receiver), smsReceiverFiles),
    ...analyzeComponents("provider", toArray(app.provider), smsReceiverFiles)
  );

  const highRiskComponents = findings.length > 0;

  return {
    packageName,
    highRiskComponents,
    suspiciousPermissions: matchedPermissions,
    smsReceiverFiles,
    analysis: highRiskComponents
      ? `Identified ${
          findings.length
        } potentially exposed component(s):\n- ${findings.join("\n- ")}`
      : "No exported services, receivers, providers, or deep-link activities detected in the manifest.",
  };
};

// Triage node to analyze the AndroidManifest.xml file deterministically
export const triageNode = async (state: AgentState): Promise<Partial<AgentState>> => {
  try {
    if (!state.manifestPath) {
      throw new Error("Manifest path is undefined.");
    }
    console.log(`[Triage] Starting manifest analysis for: ${state.manifestPath}`);
    console.log("[Triage] Reading manifest file...");
    const readFileTool = new ReadFileTool();
    const manifestContent = await readFileTool.call(state.manifestPath);

    if (manifestContent.startsWith("Error reading file:")) {
      throw new Error(manifestContent);
    }
    console.log("[Triage] Manifest read successfully. Parsing XML and analyzing components...");
    const triageResult = buildTriageResult(manifestContent);
    console.log(`[Triage] Analysis complete. Package name: ${triageResult.packageName}`);
    if (triageResult.highRiskComponents) {
      console.log(`[Triage] Found ${triageResult.suspiciousPermissions?.length || 0} suspicious permissions and other high-risk components.`);
    } else {
      console.log("[Triage] No high-risk components or suspicious permissions found.");
    }
    console.log("[Triage] Summary:\n" + triageResult.analysis);

    if (state.reportDir) {
      console.log(`[Triage] Writing analysis to report file in: ${state.reportDir}`);
      writeToReportFile(state.reportDir, "triage_analysis.md", triageResult.analysis);
    }

    return {
      triageResult,
    };
  } catch (error: any) {
    console.error("[Triage] Failure: " + error.message);
    return {
      errorMessage: `Error in triageNode: ${error.message}`,
    };
  }
};
