const fieldsContainer = document.getElementById('fields');
  const typeSelect = document.getElementById('type');
  const apiSelect = document.getElementById('apiProvider');
  const apiBadge = document.getElementById('apiBadge');
  const metaType = document.getElementById('metaType');
  const payloadPreview = document.getElementById('payloadPreview');
  const previewDiv = document.getElementById('preview');
  const sizeInput = document.getElementById('size');
  const eclevelInput = document.getElementById('eclevel');
  const fgInput = document.getElementById('fg');
  const bgInput = document.getElementById('bg');

  let currentQRUrl = '';
  let lastPayload = '';

  // Actualizar badge de API
  apiSelect.addEventListener('change', () => {
    apiBadge.textContent = apiSelect.value === 'google' ? 'Google Charts' : 'QR Server';
    generateQR();
  });

  function createField(id, label, placeholder='', type='text') {
    const wrap = document.createElement('div');
    wrap.className = 'form-group';
    const lab = document.createElement('label');
    lab.htmlFor = id;
    lab.innerText = label;
    const inp = (type === 'textarea') ? document.createElement('textarea') : document.createElement('input');
    if(type !== 'textarea') inp.type = type;
    inp.id = id;
    inp.placeholder = placeholder;
    if(type === 'textarea') inp.rows = 4;
    wrap.appendChild(lab);
    wrap.appendChild(inp);
    return wrap;
  }

  function renderFieldsFor(type) {
    fieldsContainer.innerHTML = '';
    if(type === 'url') {
      fieldsContainer.appendChild(createField('val_url','🔗 Enlace (URL)','https://www.youtube.com'));
    } else if(type === 'text') {
      fieldsContainer.appendChild(createField('val_text','📝 Texto','Escribe tu mensaje aquí...','textarea'));
    } else if(type === 'vcard') {
      fieldsContainer.appendChild(createField('v_name','👤 Nombre completo','Juan Pérez'));
      fieldsContainer.appendChild(createField('v_org','🏢 Organización','Mi Empresa'));
      fieldsContainer.appendChild(createField('v_tel','📱 Teléfono','+57 300 0000000','tel'));
      fieldsContainer.appendChild(createField('v_email','📧 Email','juan@ejemplo.com','email'));
      fieldsContainer.appendChild(createField('v_addr','📍 Dirección','Bogotá, Colombia'));
    } else if(type === 'email') {
      fieldsContainer.appendChild(createField('e_to','📧 Para','destino@ejemplo.com','email'));
      fieldsContainer.appendChild(createField('e_sub','📌 Asunto','Asunto del correo'));
      fieldsContainer.appendChild(createField('e_body','💬 Mensaje','Escribe tu mensaje...','textarea'));
    } else if(type === 'tel') {
      fieldsContainer.appendChild(createField('t_num','📱 Número telefónico','+573001234567','tel'));
    } else if(type === 'wifi') {
      fieldsContainer.appendChild(createField('w_ssid','📶 Nombre de red (SSID)','MiWiFi'));
      fieldsContainer.appendChild(createField('w_type','🔒 Seguridad','WPA'));
      fieldsContainer.appendChild(createField('w_pass','🔑 Contraseña','mipassword123'));
      fieldsContainer.appendChild(createField('w_hidden','👁️ Red oculta (true/false)','false'));
    }
  }

  renderFieldsFor(typeSelect.value);

  typeSelect.addEventListener('change',()=>{
    renderFieldsFor(typeSelect.value);
    metaType.innerText = 'Tipo: ' + typeSelect.options[typeSelect.selectedIndex].text;
  });

  function buildPayload() {
    const t = typeSelect.value;
    if(t === 'url') {
      return document.getElementById('val_url')?.value.trim() || '';
    } else if(t === 'text') {
      return document.getElementById('val_text')?.value.trim() || '';
    } else if(t === 'vcard') {
      const n = document.getElementById('v_name')?.value || '';
      const o = document.getElementById('v_org')?.value || '';
      const tel = document.getElementById('v_tel')?.value || '';
      const mail = document.getElementById('v_email')?.value || '';
      const addr = document.getElementById('v_addr')?.value || '';
      const lines = [
        'BEGIN:VCARD',
        'VERSION:3.0',
        `FN:${n}`,
        o ? `ORG:${o}` : '',
        tel ? `TEL;TYPE=CELL:${tel}` : '',
        mail ? `EMAIL;TYPE=INTERNET:${mail}` : '',
        addr ? `ADR:;;${addr}` : '',
        'END:VCARD'
      ];
      return lines.filter(Boolean).join('\n');
    } else if(t === 'email') {
      const to = document.getElementById('e_to')?.value || '';
      const sub = encodeURIComponent(document.getElementById('e_sub')?.value || '');
      const body = encodeURIComponent(document.getElementById('e_body')?.value || '');
      let uri = 'mailto:' + to;
      const q = [];
      if(sub) q.push('subject=' + sub);
      if(body) q.push('body=' + body);
      if(q.length) uri += '?' + q.join('&');
      return uri;
    } else if(t === 'tel') {
      return 'tel:' + (document.getElementById('t_num')?.value || '');
    } else if(t === 'wifi') {
      const ssid = (document.getElementById('w_ssid')?.value || '').replace(/([\\;,:])/g, '\\$1');
      const type = (document.getElementById('w_type')?.value || 'WPA').toUpperCase();
      const pass = (document.getElementById('w_pass')?.value || '').replace(/([\\;,:])/g, '\\$1');
      const hidden = (document.getElementById('w_hidden')?.value || 'false').toLowerCase() === 'true';
      return `WIFI:T:${type};S:${ssid};P:${pass};H:${hidden ? 'true' : 'false'};;`;
    }
    return '';
  }

  function rgbToHex(rgb) {
    // Convertir color #RRGGBB a formato RRGGBB sin #
    return rgb.replace('#', '');
  }

  function generateQR() {
    const payload = buildPayload();
    lastPayload = payload;
    payloadPreview.innerText = payload || '(vacío)';

    if(!payload) {
      previewDiv.innerHTML = '<div style="padding:20px;color:#999;text-align:center;">Ingresa datos para generar el QR</div>';
      return;
    }

    const size = Number(sizeInput.value) || 500;
    const api = apiSelect.value;
    const fg = rgbToHex(fgInput.value);
    const bg = rgbToHex(bgInput.value);
    const ec = eclevelInput.value || 'M';

    let qrUrl = '';

    if(api === 'google') {
      // Google Charts API
      // Formato: https://chart.googleapis.com/chart?cht=qr&chs=250x250&chl=data
      qrUrl = `https://chart.googleapis.com/chart?cht=qr&chs=${size}x${size}&chl=${encodeURIComponent(payload)}`;
    } else {
      // QR Server API
      // Formato: https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=
      // Soporta: size, color (sin #), bgcolor (sin #), qzone (quiet zone), format
      qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&data=${encodeURIComponent(payload)}&color=${fg}&bgcolor=${bg}&ecc=${ec}`;
    }

    currentQRUrl = qrUrl;

    // Mostrar imagen
    previewDiv.innerHTML = `<img src="${qrUrl}" alt="Código QR" style="max-width:100%;height:auto;" />`;
  }

  document.getElementById('generateBtn').addEventListener('click', generateQR);

  [sizeInput, eclevelInput, fgInput, bgInput, apiSelect].forEach(el => 
    el.addEventListener('change', generateQR)
  );

  let debounceTimer = null;
  function debounceGenerate(){
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(generateQR, 450);
  }
  fieldsContainer.addEventListener('input', debounceGenerate);

  // Descargar imagen
  document.getElementById('downloadBtn').addEventListener('click', async () => {
    if(!currentQRUrl) {
      alert('Genera el QR primero');
      return;
    }

    try {
      const response = await fetch(currentQRUrl);
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'qr-' + typeSelect.value + '.png';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) {
      alert('Error al descargar. Intenta con clic derecho > Guardar imagen');
    }
  });

  // Copiar texto
  document.getElementById('copyText').addEventListener('click', async () => {
    const text = buildPayload();
    if(!text){ 
      alert('No hay texto para copiar'); 
      return; 
    }
    try {
      await navigator.clipboard.writeText(text);
      alert('✅ Texto copiado al portapapeles');
    } catch (e) {
      prompt('Copia este texto:', text);
    }
  });

  // Copiar link del QR
  document.getElementById('copyLink').addEventListener('click', async () => {
    if(!currentQRUrl) {
      alert('Genera el QR primero');
      return;
    }
    try {
      await navigator.clipboard.writeText(currentQRUrl);
      alert('✅ Link del QR copiado al portapapeles');
    } catch (e) {
      prompt('Copia este link:', currentQRUrl);
    }
  });

  // Generar QR inicial con datos de ejemplo
  document.getElementById('val_url').value = 'https://www.youtube.com';
  setTimeout(generateQR, 300);