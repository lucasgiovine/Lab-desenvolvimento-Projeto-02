#!/usr/bin/env bash
# Prepara uma VM Ubuntu (22.04 ou 24.04) para receber a API. Rodar UMA vez,
# logado na VM com o usuário padrão (ex.: ubuntu):
#
#   curl -fsSL https://raw.githubusercontent.com/PortoPedro/Testando-GithubActions-CGS/main/Codigo/sistema-de-aluguel-automoveis/deploy/setup-servidor.sh | bash
set -euo pipefail

BASE="$HOME/aluguel-api"
PORTA=3000

echo "==> Memória swap de 2 GB (ajuda em VMs com pouca RAM)"
if [ ! -f /swapfile ]; then
  sudo fallocate -l 2G /swapfile
  sudo chmod 600 /swapfile
  sudo mkswap /swapfile
  sudo swapon /swapfile
  echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab > /dev/null
fi

echo "==> Instalando Node.js 24"
curl -fsSL https://deb.nodesource.com/setup_24.x | sudo -E bash -
sudo apt-get install -y nodejs

echo "==> Instalando MySQL"
sudo apt-get install -y mysql-server
sudo systemctl enable --now mysql

echo "==> Criando o banco e o usuário da aplicação"
SENHA_DB=$(openssl rand -hex 16)
sudo mysql <<SQL
CREATE DATABASE IF NOT EXISTS aluguel;
CREATE USER IF NOT EXISTS 'aluguel'@'localhost' IDENTIFIED BY '$SENHA_DB';
ALTER USER 'aluguel'@'localhost' IDENTIFIED BY '$SENHA_DB';
GRANT ALL PRIVILEGES ON aluguel.* TO 'aluguel'@'localhost';
FLUSH PRIVILEGES;
SQL

echo "==> Gravando a configuração de produção em $BASE/producao.env"
mkdir -p "$BASE"
cat > "$BASE/producao.env" <<ENV
DATABASE_URL="mysql://aluguel:$SENHA_DB@localhost:3306/aluguel"
JWT_SECRET="$(openssl rand -hex 32)"
PORT=$PORTA
ENV
chmod 600 "$BASE/producao.env"

echo "==> Registrando a API como serviço (inicia sozinha e reinicia se cair)"
sudo tee /etc/systemd/system/aluguel-api.service > /dev/null <<UNIT
[Unit]
Description=API Sistema de Aluguel de Automoveis
After=network.target mysql.service

[Service]
User=$USER
WorkingDirectory=$BASE/atual
ExecStart=/usr/bin/node dist/main
Restart=always
RestartSec=3

[Install]
WantedBy=multi-user.target
UNIT
sudo systemctl daemon-reload
sudo systemctl enable aluguel-api

echo "==> Liberando a porta $PORTA no firewall da VM"
if command -v iptables > /dev/null; then
  if ! sudo iptables -C INPUT -p tcp --dport $PORTA -j ACCEPT 2> /dev/null; then
    sudo iptables -I INPUT 1 -p tcp --dport $PORTA -j ACCEPT
  fi
  # As imagens Ubuntu da Oracle usam o netfilter-persistent para manter as regras
  if command -v netfilter-persistent > /dev/null; then
    sudo netfilter-persistent save
  fi
fi

echo
echo "Servidor pronto. A API sobe no primeiro deploy, na porta $PORTA."
