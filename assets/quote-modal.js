/* "Request Quote" popup on the AERO 55 and Marine spec pages: sends to /api/quote */
async function submitQuote() {
  const modal = document.getElementById('quoteModal');
  const fields = [...modal.querySelectorAll('[name]')];
  for (const field of fields) if (!field.reportValidity()) return;

  const data = Object.fromEntries(fields.map(f => [f.name, f.value.trim()]));
  data.part_number = document.getElementById('modalPn').textContent.replace(/^Part( Number)?:\s*/, '');
  data.cable_type = modal.dataset.cableType;
  data.subject = data.cable_type + ' Quote – ' + data.part_number;

  const button = modal.querySelector('.btn-q');
  button.disabled = true;
  button.textContent = 'Sending…';
  try {
    const res = await fetch('/api/quote', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    const json = await res.json();
    if (!json.success) throw new Error(json.error || 'Failed');
    alert('Thank you! Your quote request has been received. We will respond within 1 business day.');
    fields.forEach(f => { f.value = ''; });
    closeModal();
  } catch (err) {
    alert('Could not send. Please email sales@siechem.com directly.');
  } finally {
    button.disabled = false;
    button.textContent = 'Send Request';
  }
}
