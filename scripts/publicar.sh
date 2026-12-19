#!/usr/bin/env bash
# Publica o Receita Clara na hospedagem (cPanel) pela API do cPanel.
# Uso: npm run publicar
# Precisa de ../.hostgator (fora do repositório) com CPANEL_TOKEN, CPANEL_USER e CPANEL_HOST,
# e de ../para-enviar/receita-clara-config.php (a configuração com a chave, que fica fora do public_html).
set -euo pipefail

RAIZ="$(cd "$(dirname "$0")/.." && pwd)"
CREDENCIAIS="$RAIZ/../.hostgator"
CONFIG="$RAIZ/../para-enviar/receita-clara-config.php"
[ -f "$CREDENCIAIS" ] || { echo "Falta o arquivo $CREDENCIAIS"; exit 1; }
# shellcheck disable=SC1090
source "$CREDENCIAIS"
: "${CPANEL_TOKEN:?}" "${CPANEL_USER:?}" "${CPANEL_HOST:?}"

BASE="https://$CPANEL_HOST:2083"
AUTH="Authorization: cpanel $CPANEL_USER:$CPANEL_TOKEN"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

ok() {
  python3 -c '
import sys, json
d = json.load(sys.stdin)
if "cpanelresult" in d:  # API 2
    r = d["cpanelresult"]
    dados = r.get("data") or []
    falhou = bool(r.get("error")) or r.get("event", {}).get("result") != 1 or any(isinstance(x, dict) and x.get("result") == 0 for x in dados)
    motivo = r.get("error") or [x.get("reason") for x in dados if isinstance(x, dict) and x.get("reason")]
else:  # UAPI
    falhou = d.get("status") != 1
    motivo = d.get("errors")
if falhou:
    print("Erro:", motivo)
    sys.exit(1)
'
}

echo "1/5 Testes e build"
(cd "$RAIZ" && npm test --silent >/dev/null && npm run build --silent >/dev/null)

echo "2/5 Montando o pacote"
mkdir -p "$TMP/pacote/api/provedores"
cp -R "$RAIZ/dist/." "$TMP/pacote/"
cp "$RAIZ/api/.htaccess" "$RAIZ/api/ler-receita.php" "$RAIZ/api/prompt.php" "$TMP/pacote/api/"
# Todos os provedores (gemini, groq, claude, falha...): uma lista à mão já deixou arquivo novo de fora.
cp "$RAIZ/api/provedores/.htaccess" "$RAIZ"/api/provedores/*.php "$TMP/pacote/api/provedores/"
(cd "$TMP/pacote" && zip -qr ../receita-clara-site.zip .)

# Pasta inicial real (na HostGator pode ser /home4/usuario, não /home/usuario).
CASA="$(curl -sS -H "$AUTH" "$BASE/execute/Variables/get_user_information?name=home" | python3 -c 'import sys,json; print(json.load(sys.stdin)["data"]["home"])')"

echo "3/5 Enviando"
curl -sS --fail-with-body -H "$AUTH" "$BASE/execute/Fileman/upload_files" \
  -F "dir=public_html" -F "overwrite=1" -F "file-1=@$TMP/receita-clara-site.zip" | ok
if [ -f "$CONFIG" ]; then
  curl -sS --fail-with-body -H "$AUTH" "$BASE/execute/Fileman/upload_files" \
    -F "dir=$CASA" -F "overwrite=1" -F "file-1=@$CONFIG" | ok
  echo "    configuração enviada para fora do public_html"
fi

echo "4/5 Extraindo"
API2="$BASE/json-api/cpanel?cpanel_jsonapi_user=$CPANEL_USER&cpanel_jsonapi_apiversion=2&cpanel_jsonapi_module=Fileman&cpanel_jsonapi_func=fileop"
curl -sS --fail-with-body -H "$AUTH" "$API2&op=extract&sourcefiles=$CASA/public_html/receita-clara-site.zip&destfiles=$CASA/public_html" | ok
curl -sS --fail-with-body -H "$AUTH" "$API2&op=unlink&sourcefiles=$CASA/public_html/receita-clara-site.zip" | ok

echo "5/5 Conferindo o site"
SITE="https://$(curl -sS -H "$AUTH" "$BASE/execute/DomainInfo/list_domains" | python3 -c 'import sys,json; print(json.load(sys.stdin)["data"]["main_domain"])')"
if curl -sS --max-time 20 "$SITE/" | grep -q "Receita Clara"; then echo "    página inicial ok"; else echo "    ATENÇÃO: a página inicial não é a do Receita Clara"; exit 1; fi
if curl -sS --max-time 30 -X POST "$SITE/api/ler-receita.php" -H 'Content-Type: application/json' -d '{}' | grep -q '"erro":"vazio"'; then echo "    API ok"; else echo "    ATENÇÃO: a API não respondeu como esperado"; exit 1; fi
echo "Publicado em $SITE"
