#!/usr/bin/env bash
# Script de implantação. Roda NO SERVIDOR, chamado pelo workflow de deploy
# depois que ele copia o pacote para ~/aluguel-api/release.tgz.
#
# Uso: bash deploy.sh <commit>
set -euo pipefail

COMMIT="${1:-manual}"
BASE="$HOME/aluguel-api"

echo "==> Extraindo a versão $COMMIT"
rm -rf "$BASE/nova"
mkdir -p "$BASE/nova"
tar -xzf "$BASE/release.tgz" -C "$BASE/nova"

echo "==> Aplicando a configuração de produção"
cp "$BASE/producao.env" "$BASE/nova/.env"
echo "COMMIT_SHA=$COMMIT" >> "$BASE/nova/.env"

echo "==> Instalando as dependências de produção"
cd "$BASE/nova"
npm ci --omit=dev

echo "==> Aplicando as migrations no banco"
npx prisma migrate deploy

echo "==> Trocando a versão em execução"
cd "$BASE"
rm -rf "$BASE/anterior"
if [ -d "$BASE/atual" ]; then
  mv "$BASE/atual" "$BASE/anterior"
fi
mv "$BASE/nova" "$BASE/atual"
sudo systemctl restart aluguel-api

echo "==> Versão $COMMIT implantada"
