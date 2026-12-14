/* Show a short message at the bottom of the screen, optionally with one button:
   action = { label, run } — such a message stays longer, so there's time to click */
let toastEl = null, hideTimer = null;

export function hideToast(){
  clearTimeout(hideTimer);
  toastEl?.classList.remove('show');
}

export function toast(msg, action = null){
  if (!toastEl){
    toastEl = document.createElement('div');
    toastEl.className = 'toast';
    toastEl.setAttribute('role', 'status');
    document.body.appendChild(toastEl);
  }
  toastEl.textContent = msg;
  if (action){
    const btn = document.createElement('button');
    btn.className = 'toast-action';
    btn.textContent = action.label;
    btn.addEventListener('click', () => { hideToast(); action.run(); });
    toastEl.appendChild(btn);
  }
  toastEl.classList.add('show');
  clearTimeout(hideTimer);
  hideTimer = setTimeout(hideToast, action ? 6000 : 1800);
}
