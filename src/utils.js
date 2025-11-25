function renderReviewTable(result) {
  const reviewTableDiv = document.querySelector('.review-table');
  if (!reviewTableDiv) return;
  reviewTableDiv.classList.remove('hidden');
  reviewTableDiv.innerHTML = '';

  const h2 = document.createElement('h2');
  h2.textContent = 'Review - tables';
  reviewTableDiv.appendChild(h2);

  if (result.files && result.files.length > 0) {
    const excelsH3 = document.createElement('h3');
    excelsH3.textContent = 'Excels';
    reviewTableDiv.appendChild(excelsH3);
    result.files.forEach((file, idx) => {
      if (file.table && file.table.length > 0) {
        const section = document.createElement('div');
        section.className = 'review-section';
        const desc = (result.file_descriptions && result.file_descriptions[idx]) ? result.file_descriptions[idx] : `Excel ${idx+1}`;
        section.innerHTML = `<h4>${desc}</h4>`;
        section.appendChild(createReviewTable(file.header, file.table, 'excel', idx));
        reviewTableDiv.appendChild(section);
        const divider = document.createElement('div');
        divider.className = 'section-divider';
        reviewTableDiv.appendChild(divider);
      }
    });
  }

  if (result.manual_entries && result.manual_entries.length > 0) {
    const manualH3 = document.createElement('h3');
    manualH3.textContent = 'Manual Inputs';
    reviewTableDiv.appendChild(manualH3);
    result.manual_entries.forEach((entry, idx) => {
      const lines = entry.split(/\r?\n/);
      const desc = (lines[1] || '').replace('Description:','').trim();
      const spendingParts = (lines[2] || '').replace('Total Spending:','').trim().split(' ');
      const spending = spendingParts[0] || '0';
      const spendingCurrency = spendingParts[1] || 'sgd';
      const incomeParts = (lines[3] || '').replace('Total Income:','').trim().split(' ');
      const income = incomeParts[0] || '0';
      const incomeCurrency = incomeParts[1] || 'sgd';

      const section = document.createElement('div');
      section.className = 'review-section';
      section.innerHTML = `<h4>Manual Entry ${idx+1}</h4>`;
      const table = document.createElement('table');
      const thead = document.createElement('thead');
      const trh = document.createElement('tr');
      ['Description','Total Spending','Spending Currency','Total Income','Income Currency','Actions'].forEach(h => {
        const th = document.createElement('th'); th.textContent = h; trh.appendChild(th);
      });
      thead.appendChild(trh); table.appendChild(thead);
      const tbody = document.createElement('tbody');
      const tr = document.createElement('tr');

      const tdDesc = document.createElement('td');
      const inputDesc = document.createElement('input');
      inputDesc.value = desc; tdDesc.appendChild(inputDesc); tr.appendChild(tdDesc);
      const tdSpend = document.createElement('td');
      const inputSpend = document.createElement('input');
      inputSpend.value = spending; tdSpend.appendChild(inputSpend); tr.appendChild(tdSpend);
      const tdSpendCur = document.createElement('td');
      const selectSpendCur = document.createElement('select');
      ['sgd','usd','rmb'].forEach(opt => { const o=document.createElement('option'); o.value=opt; o.textContent=opt.toUpperCase(); if (spendingCurrency===opt) o.selected=true; selectSpendCur.appendChild(o); });
      tdSpendCur.appendChild(selectSpendCur); tr.appendChild(tdSpendCur);
      const tdIncome = document.createElement('td');
      const inputIncome = document.createElement('input');
      inputIncome.value = income; tdIncome.appendChild(inputIncome); tr.appendChild(tdIncome);
      const tdIncomeCur = document.createElement('td');
      const selectIncomeCur = document.createElement('select');
      ['sgd','usd','rmb'].forEach(opt => { const o=document.createElement('option'); o.value=opt; o.textContent=opt.toUpperCase(); if (incomeCurrency===opt) o.selected=true; selectIncomeCur.appendChild(o); });
      tdIncomeCur.appendChild(selectIncomeCur); tr.appendChild(tdIncomeCur);
      const tdAction = document.createElement('td');
      const btn = document.createElement('button');
      btn.className = 'action-btn delete-btn'; btn.textContent = '删除';
      let deleted = false;
      btn.addEventListener('click', () => {
        deleted = !deleted;
        if (deleted) { tr.classList.add('deleted'); btn.className='action-btn restore-btn'; btn.textContent='恢复'; Array.from(tr.querySelectorAll('input,select')).forEach(i=>i.disabled=true); }
        else { tr.classList.remove('deleted'); btn.className='action-btn delete-btn'; btn.textContent='删除'; Array.from(tr.querySelectorAll('input,select')).forEach(i=>i.disabled=false); }
      });
      tdAction.appendChild(btn); tr.appendChild(tdAction);
      tbody.appendChild(tr); table.appendChild(tbody);
      reviewTableDiv.appendChild(section);
      section.appendChild(table);
    });
  }

  const confirmDiv = document.createElement('div');
  confirmDiv.className = 'confirm-submit-div';
  confirmDiv.style.textAlign='center'; confirmDiv.style.margin='24px 0'; confirmDiv.style.display='block';
  const btn = document.createElement('button');
  btn.id = 'confirmSubmitBtn'; btn.className='action-btn'; btn.style.fontSize='1.1em'; btn.style.padding='8px 32px';
  btn.textContent = 'Confirm and Submit!';
  confirmDiv.appendChild(btn); reviewTableDiv.appendChild(confirmDiv);
  btn.addEventListener('click', handleConfirmSubmit);
}

function collectReviewedData() {
  const excels = [];
  const reviewSections = document.querySelectorAll('.review-section');
  reviewSections.forEach(section => {
    const h4 = section.querySelector('h4');
    if (!h4) return;
    const title = h4.textContent;
    const table = section.querySelector('table');
    if (!table) return;
    const headRow = table.querySelector('thead tr');
    let headers = [];
    if (headRow) headers = Array.from(headRow.querySelectorAll('th')).map(th => th.textContent).filter(h => h !== 'Actions');
    const tbody = table.querySelector('tbody');
    const rows = [];
    if (tbody) {
      Array.from(tbody.querySelectorAll('tr')).forEach(tr => {
        const row = {}; const tds = tr.querySelectorAll('td');
        for (let i=0;i<headers.length;i++) {
          const input = tds[i].querySelector('input,select');
          row[headers[i]] = input ? input.value : '';
        }
        row._deleted = tr.classList.contains('deleted');
        rows.push(row);
      });
    }
    if (headers.includes('Transaction Date') || headers.includes('Spending') || headers.includes('Income')) {
      excels.push({ description: title, headers, rows });
    }
  });

  const manual_entries = [];
  reviewSections.forEach(section => {
    const h4 = section.querySelector('h4');
    if (!h4) return;
    const title = h4.textContent;
    const table = section.querySelector('table');
    if (!table) return;
    const headRow = table.querySelector('thead tr');
    let headers = [];
    if (headRow) headers = Array.from(headRow.querySelectorAll('th')).map(th => th.textContent).filter(h => h !== 'Actions');
    if (headers.includes('Description') && headers.includes('Total Spending')) {
      const tr = table.querySelector('tbody tr');
      if (tr) {
        const tds = tr.querySelectorAll('td');
        manual_entries.push({
          description: tds[0].querySelector('input').value,
          spending: tds[1].querySelector('input').value,
          spending_currency: tds[2].querySelector('select').value,
          income: tds[3].querySelector('input').value,
          income_currency: tds[4].querySelector('select').value,
          _deleted: tr.classList.contains('deleted')
        });
      }
    }
  });

  const start = document.getElementById('startDate')?.value || '';
  const end = document.getElementById('endDate')?.value || '';
  return { excels, manual_entries, date_range: { start, end } };
}

function handleConfirmSubmit(event) {
  event.preventDefault();
  const reviewedData = collectReviewedData();
  console.log('Reviewed Data to Submit:', reviewedData);
  const reviewTableDiv = document.querySelector('.review-table');
  if (reviewTableDiv) {
    reviewTableDiv.classList.remove('expanded');
    reviewTableDiv.classList.add('collapsed');
  }
  if (dom.aiChatSection) {
    renderAIChat();
    const aiMsgIndex = aiChatMessages.length;
    aiChatMessages.push({ role: 'ai', content: '<span class="ai-chatbox-blinker">|</span>' });
    renderAIChatMessages();
    fetchAIChatTotalsResponseStream(reviewedData, aiMsgIndex);
  }
}

async function fetchAIChatTotalsResponseStream(reviewedData, msgIndex) {
  try {
    const res = await fetch('http://127.0.0.1:8811/api/llm', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(reviewedData)
    });
    if (!res.body) throw new Error('No response body');
    const reader = res.body.getReader();
    let decoder = new TextDecoder();
    let html = '';
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      const chunk = decoder.decode(value, { stream: true });
      html += chunk.replace(/[&<>]/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
      aiChatMessages[msgIndex] = { role: 'ai', content: html + '<span class="ai-chatbox-blinker">|</span>' };
      renderAIChatMessages();
    }
    aiChatMessages[msgIndex] = { role: 'ai', content: html };
    renderAIChatMessages();
  } catch (e) {
    aiChatMessages[msgIndex] = { role: 'ai', content: 'Error: Unable to get AI response.' };
    renderAIChatMessages();
  }
}

function createReviewTable(header, tableData, type, sectionIdx) {
  const table = document.createElement('table');
  const thead = document.createElement('thead');
  const tr = document.createElement('tr');
  header.forEach(h => { const th = document.createElement('th'); th.textContent = h; tr.appendChild(th); });
  tr.appendChild(document.createElement('th')).textContent = 'Actions';
  thead.appendChild(tr); table.appendChild(thead);

  const tbody = document.createElement('tbody');
  tableData.forEach((row) => {
    const tr = document.createElement('tr');
    header.forEach(h => {
      const td = document.createElement('td');
      const input = document.createElement('input');
      input.value = row[h] == null ? '' : row[h];
      input.disabled = !!row._deleted;
      input.addEventListener('input', () => { row[h] = input.value; });
      td.appendChild(input); tr.appendChild(td);
    });
    const tdAction = document.createElement('td');
    const btn = document.createElement('button');
    btn.className = 'action-btn ' + (row._deleted ? 'restore-btn' : 'delete-btn');
    btn.textContent = row._deleted ? '恢复' : '删除';
    btn.addEventListener('click', () => {
      row._deleted = !row._deleted;
      if (row._deleted) { tr.classList.add('deleted'); btn.className='action-btn restore-btn'; btn.textContent='恢复'; Array.from(tr.querySelectorAll('input')).forEach(i=>i.disabled=true); }
      else { tr.classList.remove('deleted'); btn.className='action-btn delete-btn'; btn.textContent='删除'; Array.from(tr.querySelectorAll('input')).forEach(i=>i.disabled=false); }
    });
    tdAction.appendChild(btn); tr.appendChild(tdAction);
    if (row._deleted) tr.classList.add('deleted');
    tbody.appendChild(tr);
  });
  table.appendChild(tbody);
  return table;
}
