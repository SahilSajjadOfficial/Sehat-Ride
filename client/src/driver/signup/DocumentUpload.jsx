import { useId, useRef, useState } from 'react';
import { CircleAlert, CircleCheck, FileText, Trash2, Upload } from 'lucide-react';
import { checkFile, formatFileSize } from './driverSignupRules.js';

// One document upload box: CNIC (front), CNIC (back) or Driving licence.
// Design: docs/ui/screens/Register as a driver.png, section 03.
// States: empty → (too large / wrong type) or chosen (green) → uploading % while Submit sends it.
//
// label:        "CNIC (front)"
// file:         the chosen File, or null
// onChange:     called with the new File, or null when removed
// allowedTypes: e.g. DOCUMENT_TYPES
// hint:         the grey "JPG, PNG or PDF · up to 5 MB" line
// progress:     0–100 while the form is being sent, otherwise null
// error:        "Please upload your driving licence" after Submit with no file, else ''
export default function DocumentUpload({ label, file, onChange, allowedTypes, hint, progress = null, error = '' }) {
  const id = useId();
  const inputRef = useRef(null);
  const [rejected, setRejected] = useState(null); // { title, detail } when the last file was refused

  // Checked here in the browser, so a too-large file is never sent.
  function pick(newFile) {
    if (!newFile) return;
    const problem = checkFile(newFile, allowedTypes);
    setRejected(problem);
    onChange(problem ? null : newFile);
  }

  function handleDrop(event) {
    event.preventDefault(); // stop the browser opening the file itself
    pick(event.dataTransfer.files[0]);
  }

  return (
    <div className="signup-field driver-upload">
      <label className="signup-label" htmlFor={id}>{label}</label>

      {/* Always here (but invisible), so "Try again" and the drop zone can open the file picker. */}
      <input
        ref={inputRef}
        id={id}
        type="file"
        className="driver-hidden-input"
        accept={allowedTypes.join(',')}
        disabled={progress !== null}
        onChange={(e) => {
          pick(e.target.files[0]);
          e.target.value = ''; // lets the same file be chosen again after removing it
        }}
      />

      {file && progress !== null && (
        <div className="driver-file">
          <FileText className="driver-file-icon" aria-hidden="true" />
          <div className="driver-file-text">
            <span className="driver-file-name">{file.name}</span>
            <span className="driver-progress" role="progressbar" aria-valuenow={progress} aria-label={`Sending ${file.name}`}>
              <span className="driver-progress-bar" style={{ width: `${progress}%` }} />
            </span>
          </div>
          <span className="driver-progress-number">{progress}%</span>
        </div>
      )}

      {file && progress === null && (
        <div className="driver-file driver-file--done">
          <FileText className="driver-file-icon" aria-hidden="true" />
          <div className="driver-file-text">
            <span className="driver-file-name">{file.name}</span>
            <span className="driver-file-size">{formatFileSize(file.size)} · ready</span>
          </div>
          <CircleCheck className="signup-status-icon signup-status-icon--valid" aria-hidden="true" />
          <button type="button" className="driver-file-remove" onClick={() => onChange(null)} aria-label={`Remove ${file.name}`}>
            <Trash2 aria-hidden="true" />
          </button>
        </div>
      )}

      {!file && rejected && <FileRejected problem={rejected} onTryAgain={() => inputRef.current.click()} />}

      {!file && !rejected && (
        <label
          htmlFor={id}
          className={`driver-dropzone ${error ? 'driver-dropzone--error' : ''}`}
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleDrop}
        >
          <span className="driver-dropzone-icon"><Upload aria-hidden="true" /></span>
          <span><strong>Tap to choose a file</strong> or drag it here</span>
          <span className="driver-dropzone-hint">{hint}</span>
        </label>
      )}

      {error && !file && (
        <p className="signup-alert driver-upload-alert" role="alert"><CircleAlert aria-hidden="true" />{error}</p>
      )}
    </div>
  );
}

// Red box shown when a file was refused, e.g. "File is too large", with a Try again button.
// Also used by the ambulance photos.
export function FileRejected({ problem, onTryAgain }) {
  return (
    <div className="driver-rejected" role="alert">
      <CircleAlert className="signup-status-icon signup-status-icon--error" aria-hidden="true" />
      <div className="driver-rejected-text">
        <strong>{problem.title}</strong>
        <span>{problem.detail}</span>
      </div>
      <button type="button" className="signup-retry" onClick={onTryAgain}>Try again</button>
    </div>
  );
}
