var dom = {
  form: document.querySelector('.form'),
  addInput: document.getElementById('addInputBtn'),
  inputs: document.querySelector('.inputs'),
  reviewTable: document.querySelector('.review-table'),
  aiChatSection: document.querySelector('.AI-chat-section'),
};

(function attachFormHandlers(){
  const form = document.getElementById('mainForm');
  if (!form) return;

  const collected = [];

  document.getElementById('addInputBtn').addEventListener('click', () => {
    const typeSel = document.getElementById('inputType');
    const type = typeSel.value;

    const start = document.getElementById('startDate').value;
    const end = document.getElementById('endDate').value;

    if (type === 'manual') {
      const desc = form.querySelector('div#manualInputs input[name="description"]').value || '';
      const spending = form.querySelector('div#manualInputs input[name="spending"]').value || '0';
      const spendCur = form.querySelector('div#manualInputs select[name="spending-currency"]').value || 'sgd';
      const income = form.querySelector('div#manualInputs input[name="income"]').value || '0';
      const incomeCur = form.querySelector('div#manualInputs select[name="income-currency"]').value || 'sgd';
      collected.push({ kind: 'manual', payload: { desc, spending, spendCur, income, incomeCur } });
    } else {
      const desc = form.querySelector('div#excelInputs input[name="description"]').value || '';
      const file = form.querySelector('div#excelInputs input[name="excel-file"]').files[0];
      const cur = form.querySelector('div#excelInputs select[name="file-currency"]').value || 'sgd';
      collected.push({ kind: 'file', payload: { desc, file, cur } });
    }
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const texts = [];
    const files = [];

    const start = document.getElementById('startDate').value;
    const end = document.getElementById('endDate').value;
    texts.push(`Overall Start Date: ${start}`);
    texts.push(`Overall End Date: ${end}`);

    collected.forEach((item, idx) => {
      if (item.kind === 'manual') {
        const p = item.payload;
        texts.push(
          `Manual Entry ${idx+1}:\nDescription: ${p.desc}\nTotal Spending: ${p.spending} ${p.spendCur}\nTotal Income: ${p.income} ${p.incomeCur}\n`
        );
      } else if (item.kind === 'file') {
        const p = item.payload;
        if (p.file) files.push(p.file);
        texts.push(`File ${idx+1}, Currency: ${p.cur}, description: ${p.desc}`);
      }
    });

    const fd = new FormData();
    texts.forEach(t => fd.append('texts', t));
    files.forEach(f => fd.append('files', f));

    const result = await convert(fd);
    renderReviewTable(result);
  });
})();
