import {btn, el, field} from './pos-admin.mjs';

const maxBytes = 2 * 1024 * 1024;
const imageTypes = ['image/jpeg', 'image/png', 'image/webp'];

export function createEmployeePhotoEditor(dialog, employee) {
  const node = el('section', undefined, 'employee-photo-editor');
  const preview = el('img', undefined, 'employee-photo-preview');
  const controls = el('div', undefined, 'employee-photo-controls');
  const file = field('Upload photo · JPG, PNG or WebP · 2 MB max', '', 'file');
  const message = el('p');
  message.setAttribute('role', 'status');
  file.input.accept = imageTypes.join(',');
  preview.alt = employee.hasPhoto ? employee.name : 'No employee photo';
  if (employee.hasPhoto) preview.src = employee.photo;

  const camera = el('div', undefined, 'employee-camera');
  const video = el('video');
  video.autoplay = true;
  video.playsInline = true;
  video.muted = true;
  camera.hidden = true;
  let cameraRequest = 0;
  let photo;
  let previewURL;

  function setPhoto(image) {
    if (!imageTypes.includes(image.type) || image.size < 9 || image.size > maxBytes) {
      message.textContent = 'Choose a JPG, PNG or WebP image up to 2 MB.';
      return;
    }
    photo = image;
    if (previewURL) URL.revokeObjectURL(previewURL);
    previewURL = URL.createObjectURL(image);
    preview.src = previewURL;
    preview.alt = 'Selected employee photo';
    message.textContent = 'Photo ready to save.';
  }

  function stopCamera() {
    cameraRequest++;
    video.srcObject?.getTracks().forEach(track => track.stop());
    video.srcObject = null;
    camera.hidden = true;
    openCamera.hidden = false;
  }

  const openCamera = btn('Open camera', async () => {
    message.textContent = '';
    if (!navigator.mediaDevices?.getUserMedia) {
      message.textContent = 'Camera access is unavailable. Use Upload photo to choose an image.';
      return;
    }
    const request = ++cameraRequest;
    openCamera.hidden = true;
    camera.hidden = false;
    capture.disabled = true;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {facingMode: {ideal: 'user'}},
      });
      if (!dialog.open || request !== cameraRequest) {
        stream.getTracks().forEach(track => track.stop());
        return;
      }
      video.srcObject = stream;
      await video.play();
      if (request === cameraRequest) capture.disabled = false;
    } catch {
      if (request !== cameraRequest) return;
      stopCamera();
      message.textContent = 'Could not open the camera. Check camera permissions or use Upload photo.';
    }
  });

  const capture = btn('Take photo', async () => {
    if (!video.videoWidth || !video.videoHeight) return;
    const request = cameraRequest;
    const canvas = el('canvas');
    const scale = Math.min(1, 1024 / Math.max(video.videoWidth, video.videoHeight));
    canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
    canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
    canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height);
    const image = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.85));
    if (request !== cameraRequest || !dialog.open) return;
    if (!image) {
      message.textContent = 'Could not take the photo. Try again or use Upload photo.';
      return;
    }
    setPhoto(image);
    stopCamera();
  });

  camera.append(video, capture, btn('Close camera', stopCamera));
  controls.append(file.node, openCamera, camera, message);
  node.append(preview, controls);
  file.input.onchange = () => {
    const image = file.input.files[0];
    if (!image) return;
    stopCamera();
    setPhoto(image);
    file.input.value = '';
  };
  dialog.addEventListener('close', () => {
    stopCamera();
    if (previewURL) URL.revokeObjectURL(previewURL);
  }, {once: true});
  return {node, get photo() { return photo; }};
}
