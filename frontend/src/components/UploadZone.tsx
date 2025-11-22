import React, { useCallback } from 'react';
import { Upload, FileUp } from 'lucide-react';
import './UploadZone.css';

interface UploadZoneProps {
  onFileSelect: (file: File) => void;
  isUploading: boolean;
}

export const UploadZone: React.FC<UploadZoneProps> = ({ onFileSelect, isUploading }) => {
  const handleDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      if (isUploading) return;
      
      const files = e.dataTransfer.files;
      if (files.length > 0 && files[0].name.endsWith('.apk')) {
        onFileSelect(files[0]);
      } else {
        alert('Please upload a valid .apk file');
      }
    },
    [onFileSelect, isUploading]
  );

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      onFileSelect(e.target.files[0]);
    }
  };

  return (
    <div
      className={`upload-zone ${isUploading ? 'disabled' : ''}`}
      onDrop={handleDrop}
      onDragOver={(e) => e.preventDefault()}
    >
      <input
        type="file"
        id="file-upload"
        accept=".apk"
        onChange={handleChange}
        disabled={isUploading}
        style={{ display: 'none' }}
      />
      <label htmlFor="file-upload" className="upload-label">
        <div className="icon-container">
            {isUploading ? <FileUp className="animate-bounce" /> : <Upload />}
        </div>
        <h3>{isUploading ? 'Uploading & Analyzing...' : 'Drag & Drop APK here'}</h3>
        <p>or click to browse</p>
      </label>
    </div>
  );
};
