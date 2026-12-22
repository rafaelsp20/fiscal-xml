const uploadForm = document.querySelector('#upload-form');
const uploadStatus = document.querySelector('#upload-status');
const documentsBody = document.querySelector('#documents-body');
const refreshButton = document.querySelector('#refresh-button');
const detailsPanel = document.querySelector('#details-panel');
const detailsList = document.querySelector('#details-list');
const detailsJson = document.querySelector('#details-json');
const closeDetails = document.querySelector('#close-details');
const deleteCteButton = document.querySelector('#delete-cte');
const driveStatus = document.querySelector('#drive-status');
const driveAuth = document.querySelector('#drive-auth');
const driveProcess = document.querySelector('#drive-process');
const navButtons = document.querySelectorAll('[data-view]');
const viewPanels = document.querySelectorAll('[data-view-panel]');
const pageTitle = document.querySelector('#page-title');
const pageDescription = document.querySelector('#page-description');
const documentCount = document.querySelector('#document-count');
let currentDocumentId;

function formatDate(value) {
  if (!value) return '-';
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? '-'
    : date.toLocaleString('pt-BR');
}

function formatCurrency(value) {
  if (value === null || value === undefined) return '-';
  return Number(value).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
}

function createCell(value) {
  const cell = document.createElement('td');
  cell.textContent = value ?? '-';
  return cell;
}

function switchView(viewName) {
  const titles = {
    import: 'Importar documentos',
    documents: 'Documentos importados',
    drive: 'Google Drive',
  };
  const descriptions = {
    import: 'Envie arquivos XML individualmente para processamento.',
    documents: 'Consulte os documentos armazenados e seus dados extraídos.',
    drive: 'Autorize sua conta Gmail e processe os arquivos da pasta.',
  };

  pageTitle.textContent = titles[viewName] ?? titles.import;
  pageDescription.textContent =
    descriptions[viewName] ?? descriptions.import;

  navButtons.forEach((button) => {
    button.classList.toggle('active', button.dataset.view === viewName);
  });

  viewPanels.forEach((panel) => {
    const isActive = panel.dataset.viewPanel === viewName;
    panel.hidden = !isActive;
    panel.classList.toggle('active', isActive);
  });
}

function renderDocuments(documents) {
  documentsBody.replaceChildren();
  documentCount.textContent = String(documents.length);

  if (documents.length === 0) {
    const row = document.createElement('tr');
    const cell = createCell('Nenhum documento importado.');
    cell.colSpan = 7;
    row.append(cell);
    documentsBody.append(row);
    return;
  }

  for (const item of documents) {
    const row = document.createElement('tr');
    row.append(
      createCell(item.kind),
      createCell(item.number),
      createCell(item.series),
      createCell(formatDate(item.issueDate)),
      createCell(item.issuerName),
      createCell(item.recipientName),
      createCell(formatCurrency(item.totalValue)),
    );
    row.addEventListener('click', () => loadDetails(item.id));
    documentsBody.append(row);
  }
}

async function loadDocuments() {
  try {
    const response = await fetch('/api/documents');
    if (!response.ok) throw new Error('Não foi possível listar os documentos.');
    renderDocuments(await response.json());
  } catch (error) {
    uploadStatus.textContent = error.message;
  }
}

async function loadDriveStatus() {
  try {
    const response = await fetch('/api/google-drive/status');
    if (!response.ok) {
      throw new Error('Não foi possível verificar o Google Drive.');
    }
    const status = await response.json();

    if (!status.configured) {
      driveStatus.textContent =
        'Configure GOOGLE_CLIENT_ID e GOOGLE_CLIENT_SECRET no arquivo .env.';
      driveAuth.disabled = true;
      driveProcess.disabled = true;
      return;
    }

    if (!status.folderId) {
      driveStatus.textContent =
        'Configure GOOGLE_DRIVE_FOLDER_ID no arquivo .env.';
      driveAuth.disabled = true;
      driveProcess.disabled = true;
      return;
    }

    driveAuth.disabled = false;
    driveProcess.disabled = !status.authenticated;
    driveStatus.textContent = status.authenticated
      ? 'Conta Gmail autorizada. A pasta está pronta para processamento.'
      : 'Autorize a conta Gmail que possui acesso à pasta.';
  } catch (error) {
    driveStatus.textContent = error.message;
  }
}

function addDetail(label, value) {
  const wrapper = document.createElement('div');
  const term = document.createElement('dt');
  const description = document.createElement('dd');
  term.textContent = label;
  description.textContent = value ?? '-';
  wrapper.append(term, description);
  detailsList.append(wrapper);
}

async function loadDetails(id) {
  try {
    const response = await fetch(`/api/documents/${id}`);
    if (!response.ok) throw new Error('Não foi possível abrir o documento.');
    const document = await response.json();
    currentDocumentId = document.id;

    detailsList.replaceChildren();
    addDetail('Tipo', document.kind);
    addDetail('Chave', document.key);
    addDetail('Número', document.number);
    addDetail('Série', document.series);
    addDetail('Emissão', formatDate(document.issueDate));
    addDetail('Emitente', document.issuerName);
    addDetail('Documento emitente', document.issuerDocument);
    addDetail('Destinatário', document.recipientName);
    addDetail('Documento destinatário', document.recipientDocument);
    addDetail('Valor', formatCurrency(document.totalValue));
    detailsJson.textContent = JSON.stringify(document.parsedJson, null, 2);
    deleteCteButton.hidden = document.kind !== 'CTE';
    detailsPanel.hidden = false;
    detailsPanel.scrollIntoView({ behavior: 'smooth' });
  } catch (error) {
    uploadStatus.textContent = error.message;
  }
}

uploadForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const formData = new FormData(uploadForm);
  const kind = document.querySelector('#document-kind').value;
  uploadStatus.textContent = 'Importando...';

  try {
    const response = await fetch(`/api/documents/import/${kind}`, {
      method: 'POST',
      body: formData,
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.message ?? 'Falha ao importar o XML.');
    }

    uploadStatus.textContent = `CTe ${result.key} importado com sucesso.`;
    uploadForm.reset();
    await loadDocuments();
  } catch (error) {
    uploadStatus.textContent = error.message;
  }
});

deleteCteButton.addEventListener('click', async () => {
  if (!currentDocumentId) {
    return;
  }

  const confirmed = window.confirm(
    'Excluir este CTe do banco de dados? O arquivo original do Google Drive não será removido.',
  );
  if (!confirmed) {
    return;
  }

  deleteCteButton.disabled = true;
  try {
    const response = await fetch(`/api/documents/${currentDocumentId}`, {
      method: 'DELETE',
    });

    if (!response.ok) {
      const result = await response.json();
      throw new Error(result.message ?? 'Falha ao excluir o CTe.');
    }

    uploadStatus.textContent = 'CTe excluído do banco de dados.';
    detailsPanel.hidden = true;
    currentDocumentId = undefined;
    await loadDocuments();
  } catch (error) {
    uploadStatus.textContent = error.message;
  } finally {
    deleteCteButton.disabled = false;
  }
});

refreshButton.addEventListener('click', loadDocuments);
navButtons.forEach((button) => {
  button.addEventListener('click', () => {
    switchView(button.dataset.view);
  });
});
driveAuth.addEventListener('click', async () => {
  try {
    const response = await fetch('/api/google-drive/auth-url');
    const result = await response.json();
    if (!response.ok) throw new Error(result.message ?? 'Falha ao iniciar autorização.');
    window.location.href = result.url;
  } catch (error) {
    driveStatus.textContent = error.message;
  }
});

driveProcess.addEventListener('click', async () => {
  driveProcess.disabled = true;
  driveStatus.textContent = 'Processando arquivos da pasta...';

  try {
    const response = await fetch('/api/google-drive/process', {
      method: 'POST',
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.message ?? 'Falha ao processar a pasta.');

    driveStatus.textContent =
      `${result.imported} importados, ${result.duplicates} duplicados, ` +
      `${result.unsupported.length} não suportados (${result.filesScanned} arquivos analisados).`;
    await loadDocuments();
  } catch (error) {
    driveStatus.textContent = error.message;
  } finally {
    driveProcess.disabled = false;
  }
});
closeDetails.addEventListener('click', () => {
  detailsPanel.hidden = true;
});

void loadDocuments();
void loadDriveStatus();
