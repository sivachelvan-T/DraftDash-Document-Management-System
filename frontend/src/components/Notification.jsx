import React, { useState, useEffect, useCallback } from 'react';

let listeners = [];
let counter = 0;

/** Global notify helper: import { notify } from this file and call notify('message', 'success'|'error'|'info') */
export function notify(message, type = 'success') {
  const item = { id: ++counter, message, type };
  listeners.forEach((listener) => listener(item));
}

function Notification() {
  const [items, setItems] = useState([]);

  useEffect(() => {
    const handler = (item) => {
      setItems((prev) => [...prev, item]);
      setTimeout(() => {
        setItems((prev) => prev.filter((i) => i.id !== item.id));
      }, 4000);
    };
    listeners.push(handler);
    return () => {
      listeners = listeners.filter((l) => l !== handler);
    };
  }, []);

  const dismiss = useCallback((id) => {
    setItems((prev) => prev.filter((i) => i.id !== id));
  }, []);

  return (
    <div className="notification-stack">
      {items.length === 0 ? null : items.map((item) => (
        <div key={item.id} className={`notification notification-${item.type}`}>
          <span className="notification-message">{item.message}</span>
          <button
            className="notification-close"
            onClick={() => dismiss(item.id)}
            aria-label="Dismiss"
          >
            &times;
          </button>
        </div>
      ))}
    </div>
  );

}

export default Notification;