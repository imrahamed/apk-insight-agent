
import { v4 as uuidv4 } from 'uuid';
import * as fs from 'fs';
import { join } from 'path';

export const createReportDirectory = (): string => {
  const reportId = uuidv4();
  const reportDir = `report-${reportId}`;
  fs.mkdirSync(reportDir, { recursive: true });
  return reportDir;
};

export const writeToReportFile = (
  reportDir: string,
  filename: string,
  content: string
) => {
  const reportPath = join(reportDir, filename);
  fs.writeFileSync(reportPath, content);
};

export const readFromReportFile = (
  reportDir: string,
  filename: string
): string => {
  const reportPath = join(reportDir, filename);
  return fs.readFileSync(reportPath, "utf-8");
};
