import React from 'react';
import './ReportViewer.css';
import ReactMarkdown from 'react-markdown'; 
// Actually, let's just display pre-formatted text to avoid extra deps if not requested, 
// but the plan mentioned "ReportViewer". I'll use a simple pre block for now or basic HTML structure.
// Wait, I can use a simple markdown parser or just display it. 
// Let's stick to a simple display for now to minimize deps, or just render it as text.
// Better yet, I'll assume we can just render it in a nice container.

interface ReportViewerProps {
  report: string | null;
}

export const ReportViewer: React.FC<ReportViewerProps> = ({ report }) => {
  if (!report) return null;

  return (
    <div className="report-viewer">
      <div className="report-header">
        <h2>Analysis Report</h2>
      </div>
      <div className="report-content">
        <ReactMarkdown>{report}</ReactMarkdown>
      </div>
    </div>
  );
};
