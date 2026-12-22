# Leitor de documentos fiscais

Aplicação NestJS para importar XMLs de CTe, armazenar os dados em PostgreSQL e consultar os documentos por uma interface web integrada.

## Recursos atuais

- Upload de XML de CTe
- Extração de chave, número, série, emissão, emitente, destinatário e valor
- Persistência idempotente por tipo + chave
- Listagem e consulta detalhada
- Registro de parsers preparado para DANFE e NFS-e
- OAuth com conta Gmail e leitura única de uma pasta do Google Drive
- Processamento de XML de CTe e XML de NF-e/DANFE

## Requisitos

- Node.js 22 ou superior
- npm
- PostgreSQL 16 (ou Docker com Docker Compose)

## Execução local

1. Instale as dependências:

   ```bash
   npm install
   ```

2. Copie o arquivo de ambiente:

   ```bash
   copy .env.example .env
   ```

3. Inicie o PostgreSQL:

   ```bash
   docker compose up -d
   ```

4. Execute as migrations:

   ```bash
   npm run migration:run
   ```

5. Inicie a aplicação:

   ```bash
   npm run start:dev
   ```

6. Acesse `http://localhost:3000`.

## Google Drive via conta Gmail

1. No Google Cloud Console, crie um cliente OAuth 2.0 do tipo **Aplicativo da Web**.
2. Configure o URI de redirecionamento:

   ```text
   http://localhost:3000/api/google-drive/oauth2callback
   ```

3. Na tela de consentimento, adicione sua conta Gmail como usuário de teste.
4. Compartilhe a pasta do Google Drive com essa conta Gmail.
5. Adicione ao `.env`:

   ```env
   GOOGLE_CLIENT_ID=seu_client_id
   GOOGLE_CLIENT_SECRET=seu_client_secret
   GOOGLE_REDIRECT_URI=http://localhost:3000/api/google-drive/oauth2callback
   GOOGLE_DRIVE_FOLDER_ID=1agqkgrFne4lS9SeRStfJD8_zlzAXBCJN
   GOOGLE_TOKENS_FILE=google-drive-token.json
   ```

6. Reinicie o servidor e clique em **Autorizar conta Gmail** na interface.
7. Clique em **Processar pasta** para ler os arquivos existentes uma vez.

Arquivos PDF de DANFE exigem OCR e ainda não são processados automaticamente.

## Testes

```bash
npm test
```

## Próximos leitores

Para adicionar DANFE ou NFS-e, implemente um parser que respeite `DocumentParser`, registre-o no `DocumentParserRegistry` e habilite a opção correspondente na interface.
