import { useState, useEffect } from 'react';
import { io, Socket } from 'socket.io-client';
import axios from 'axios';
import { UploadZone } from './components/UploadZone';
import { LogTerminal } from './components/LogTerminal';
import { ReportViewer } from './components/ReportViewer';
import './App.css';

// Connect to the backend server
const socket: Socket = io('http://localhost:3000');

function App() {
  const [logs, setLogs] = useState<string[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [report, setReport] = useState<string | null>(null);
  const [socketId, setSocketId] = useState<string>('');

  useEffect(() => {
    socket.on('connect', () => {
      console.log('Connected to server:', socket.id);
      setSocketId(socket.id || '');
    });

    socket.on('log', (data: { message: string }) => {
      setLogs((prev) => [...prev, data.message]);
    });

    socket.on('report', (data: { report: string }) => {
      setReport(data.report);
      setIsUploading(false);
    });

    socket.on('error', (data: { message: string }) => {
      console.error('Error:', data.message);
      setLogs((prev) => [...prev, `\x1b[1;31mError: ${data.message}\x1b[0m`]);
      setIsUploading(false);
    });

    socket.on('status', (data: { status: string }) => {
        if (data.status === 'completed') {
            setIsUploading(false);
        }
    });

    return () => {
      socket.off('connect');
      socket.off('log');
      socket.off('report');
      socket.off('error');
      socket.off('status');
    };
  }, []);

  const handleFileSelect = async (file: File) => {
    setIsUploading(true);
    setLogs([]); // Clear previous logs
    setReport(null); // Clear previous report

    const formData = new FormData();
    formData.append('apk', file);
    formData.append('socketId', socketId);

    try {
      await axios.post('http://localhost:3000/api/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
    } catch (error) {
      console.error('Upload failed:', error);
      setLogs((prev) => [...prev, '\x1b[1;31mUpload failed. Please try again.\x1b[0m']);
      setIsUploading(false);
    }
  };

  return (
    <div className="app-container">
      <header className="app-header">
        <h1>Android Security Agent</h1>
        <p>Upload an APK to analyze vulnerabilities and permissions</p>
      </header>

      <main className="app-main">
        <UploadZone onFileSelect={handleFileSelect} isUploading={isUploading} />
        
        <LogTerminal logs={logs} />
        
        <ReportViewer report={report} />
      </main>
    </div>
  );
}

export default App;
