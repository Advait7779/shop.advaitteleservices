import { useEffect, useId, useRef, useState } from 'react';
import api from '../../services/api';

export default function DeleteRecordDialog({ title, description, endpoint, needsPaymentConfirmation, onClose, onDeleted }) {
  const dialogRef = useRef(null);
  const keepButtonRef = useRef(null);
  const titleId = useId();
  const descriptionId = useId();
  const [deleting, setDeleting] = useState(false);
  const [verifiedUnpaid, setVerifiedUnpaid] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog.showModal();
    keepButtonRef.current.focus();
  }, []);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (deleting || (needsPaymentConfirmation && !verifiedUnpaid)) return;
    setDeleting(true);
    setError('');

    try {
      const config = needsPaymentConfirmation ? { data: { verifiedUnpaid } } : undefined;
      await api.delete(endpoint, config);
      dialogRef.current?.close();
      onDeleted();
    } catch (error) {
      setError(error.response?.data?.message || 'Could not delete this record. Please try again.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <dialog ref={dialogRef} aria-labelledby={titleId} aria-describedby={descriptionId}
      onCancel={(event) => { if (deleting) event.preventDefault(); }} onClose={onClose}
      className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-2xl border border-brand-200 bg-white p-5 text-[#172536] shadow-xl backdrop:bg-[#172536]/60 sm:p-6">
      <form onSubmit={handleSubmit}>
        <h2 id={titleId} className="text-lg font-bold">{title}</h2>
        <p id={descriptionId} className="mt-2 text-sm text-gray-600">{description}</p>
        {needsPaymentConfirmation && (
          <label className="mt-4 flex items-start gap-2 rounded-lg bg-brand-50 p-3 text-xs leading-relaxed">
            <input type="checkbox" className="mt-0.5 accent-brand-700" checked={verifiedUnpaid}
              onChange={(event) => setVerifiedUnpaid(event.target.checked)} disabled={deleting} />
            <span>I checked the original Razorpay account and confirmed this order has no authorized or captured payment.</span>
          </label>
        )}
        {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-xs text-red-700">{error}</p>}
        <div className="mt-6 flex justify-end gap-2">
          <button ref={keepButtonRef} type="button" disabled={deleting} onClick={() => dialogRef.current?.close()}
            className="rounded-lg border border-brand-200 px-4 py-2.5 text-xs font-bold text-brand-700 disabled:opacity-50">Keep Record</button>
          <button type="submit" disabled={deleting || (needsPaymentConfirmation && !verifiedUnpaid)}
            className="rounded-lg bg-red-700 px-4 py-2.5 text-xs font-bold text-white hover:bg-red-800 disabled:opacity-50">
            {deleting ? 'Deleting…' : 'Delete Permanently'}
          </button>
        </div>
      </form>
    </dialog>
  );
}
