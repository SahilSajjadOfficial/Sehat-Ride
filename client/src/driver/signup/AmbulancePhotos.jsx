import { useEffect, useId, useRef, useState } from 'react';
import { CircleAlert, Plus, Upload, X } from 'lucide-react';
import { checkFile, MAX_PHOTOS, PHOTO_TYPES } from './driverSignupRules.js';
import { FileRejected } from './DocumentUpload.jsx';

// "Ambulance photos": 2 to 4 pictures, shown as thumbnails with a remove button on each.
// Design: docs/ui/screens/Register as a driver.png, section 03.
//
// photos:   list of chosen Files
// onChange: called with the new list
// disabled: true while the form is being sent
// error:    "Add at least 2 ambulance photos" after Submit with too few, else ''
export default function AmbulancePhotos({ photos, onChange, disabled = false, error = '' }) {
  const id = useId();
  const inputRef = useRef(null);
  const [rejected, setRejected] = useState(null); // { title, detail } for a refused file

  // A temporary browser address for each photo, so it can be shown before it is sent.
  // Made and freed in the same effect, so they are never used after being freed.
  const [previews, setPreviews] = useState([]);
  useEffect(() => {
    const urls = photos.map((photo) => URL.createObjectURL(photo));
    setPreviews(urls);
    return () => urls.forEach((url) => URL.revokeObjectURL(url)); // free memory
  }, [photos]);

  // Several photos can be chosen at once; extra ones past 4 are ignored.
  function add(fileList) {
    const files = Array.from(fileList).slice(0, MAX_PHOTOS - photos.length);
    const good = [];
    let problem = null;
    for (const file of files) {
      const fileProblem = checkFile(file, PHOTO_TYPES);
      if (fileProblem) problem = fileProblem;
      else good.push(file);
    }
    setRejected(problem);
    if (good.length) onChange([...photos, ...good]);
  }

  function remove(index) {
    onChange(photos.filter((_, i) => i !== index));
  }

  function handleDrop(event) {
    event.preventDefault();
    if (!disabled) add(event.dataTransfer.files);
  }

  const canAdd = photos.length < MAX_PHOTOS && !disabled;

  return (
    <div className="signup-field driver-upload">
      <label className="signup-label" htmlFor={id}>Ambulance photos</label>
      <p className="signup-message">One from outside, and inside showing the equipment you ticked.</p>

      <input
        ref={inputRef}
        id={id}
        type="file"
        className="driver-hidden-input"
        accept={PHOTO_TYPES.join(',')}
        multiple
        disabled={!canAdd}
        onChange={(e) => {
          add(e.target.files);
          e.target.value = '';
        }}
      />

      {rejected && <FileRejected problem={rejected} onTryAgain={() => inputRef.current.click()} />}

      {photos.length === 0 ? (
        <label
          htmlFor={id}
          className={`driver-dropzone ${error ? 'driver-dropzone--error' : ''}`}
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleDrop}
        >
          <span className="driver-dropzone-icon"><Upload aria-hidden="true" /></span>
          <strong>Add 2 to 4 photos</strong>
          <span className="driver-dropzone-hint">JPG or PNG · up to 5 MB each</span>
        </label>
      ) : (
        <>
          <ul className="driver-photos">
            {photos.map((photo, index) => (
              <li key={`${photo.name}-${index}`} className="driver-photo">
                {previews[index] && <img src={previews[index]} alt={`Ambulance photo ${index + 1}`} />}
                {!disabled && (
                  <button type="button" className="driver-photo-remove" onClick={() => remove(index)} aria-label={`Remove photo ${index + 1}`}>
                    <X aria-hidden="true" />
                  </button>
                )}
              </li>
            ))}

            {canAdd && (
              <li>
                <label htmlFor={id} className="driver-photo-add" onDragOver={(e) => e.preventDefault()} onDrop={handleDrop}>
                  <Plus aria-hidden="true" />
                  Add
                </label>
              </li>
            )}
          </ul>
          <p className="signup-message">{photos.length} of {MAX_PHOTOS} added</p>
        </>
      )}

      {error && photos.length < 2 && (
        <p className="signup-alert driver-upload-alert" role="alert"><CircleAlert aria-hidden="true" />{error}</p>
      )}
    </div>
  );
}
