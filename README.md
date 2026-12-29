# Ventura's Informática — Sistema de Gestão 2.1

## Como executar
1. Extraia o ZIP para uma pasta no Windows.
2. Abra `venturas_informatica` e dê dois cliques em `index.html` (Chrome ou Edge).
3. Não precisa instalar nada.

## Atualizando da 2.0
Exporte um backup, extraia a 2.1 e abra no mesmo navegador. Os dados são copiados para o novo armazenamento (IndexedDB). A cópia antiga não é apagada, mas também não é mais atualizada: **não volte a usar a 2.0**.

## Backup automático no OneDrive
1. Crie a pasta `Backups Venturas` dentro do OneDrive.
2. No sistema: **Minha empresa → Escolher pasta de backup** e selecione essa pasta.
3. Se o navegador perguntar, permita editar os arquivos (se houver a opção de permitir sempre, use-a).
4. Confira o ícone de sincronização do OneDrive no Windows.

Um arquivo por dia é gravado após as alterações. Arquivos antigos não são apagados. Para restaurar, use **Importar backup**.
Não use a mesma pasta em dois computadores: um sobrescreveria o backup do outro. Backup não é sincronização.

## Vindo da versão 1
1. Antes de tudo, na v1: **Minha empresa → Exportar backup**.
2. Na v2.0: **Minha empresa → Importar backup**.
No mesmo navegador, a v2.0 normalmente já encontra os dados da v1 sozinha. Ela grava em um espaço separado e não altera os dados da v1.

## Primeiros passos
1. Em **Minha empresa**, preencha os dados. A logo da Ventura's já vem aplicada; é possível trocá-la ali (PNG, JPG, WEBP ou SVG).
2. Cadastre as peças em **Peças e estoque**.

## Fluxo de trabalho
Orçamento → assinatura/aprovação → **Gerar ordem de serviço** → **Registrar entrada** → acompanhamento técnico → **Receber** (gera o recibo) → **Registrar saída**.
Também é possível começar direto pela entrada do equipamento, que já abre a OS.

## Regras importantes
- Peças escolhidas do estoque são baixadas ao salvar a OS; voltam se o item for removido ou a OS cancelada.
- O orçamento não baixa estoque.
- "A receber" considera as ordens de serviço não canceladas e as contas avulsas. Orçamento só entra depois de virar OS.
- Recibos não são apagados: o estorno marca como cancelado.
- Comprar peça só vira despesa se a opção for marcada na movimentação de estoque.
- Para PDF, clique em "PDF / Imprimir" e escolha "Salvar como PDF".

## Limitações
- Dados de trabalho salvos no navegador deste computador (IndexedDB). Sem login e sem sincronização. **Mantenha o backup ativo.**
- A assinatura na tela é uma imagem com nome, data e hora; não é assinatura digital certificada (ICP-Brasil).
- Recibo não substitui nota fiscal.
- O WhatsApp abre uma mensagem pronta; o PDF deve ser anexado manualmente.

## Estrutura
`index.html`, `styles.css` e `js/`: `core` (dados), `backup`, `documents` (PDFs), `signature`, `registry` (cadastros e empresa), `quotes`, `orders`, `movements`, `stock`, `finance` (financeiro e recibos), `app` (menu e painel).
