#!/usr/bin/env bash
#
# publish.sh — zgradi produkcijsko sliko, jo objavi v Docker Hub kot :latest in sproži
# deploy v Dokployu (zaženi na razvojnem računalniku).
#
#   ./publish.sh              # gradnja + push :latest + deploy
#   ./publish.sh --no-deploy  # gradnja + push, brez deploya
#   ./publish.sh --no-push    # samo lokalna gradnja
#
# Okolje:
#   DOCKER_REPO   privzeto iztokvozlic/t-plan
#   PLATFORM      privzeto linux/amd64 (strežnik)
#   .env.deploy   DOKPLOY_URL, DOKPLOY_API_KEY (ni v gitu), DOKPLOY_APP_ID (neobvezno)
#
# Commit, iz katerega je slika zgrajena, je zapisan v oznaki slike
# (docker inspect -f '{{ index .Config.Labels "org.opencontainers.image.revision" }}' <slika>).

set -euo pipefail
cd "$(dirname "$0")"

REPO="${DOCKER_REPO:-iztokvozlic/t-plan}"
PLATFORM="${PLATFORM:-linux/amd64}"
PUSH=1
DEPLOY=1
case "${1:-}" in
  --no-push) PUSH=0; DEPLOY=0 ;;
  --no-deploy) DEPLOY=0 ;;
esac

# Objavi se samo commitana koda — slika mora ustrezati commitu
if [[ -n "$(git status --porcelain)" ]]; then
  echo "Delovni imenik ima necommitane spremembe. Najprej jih commitajte." >&2
  exit 1
fi

REVISION="$(git rev-parse --short HEAD)"

echo "==> Gradnja ${REPO}:latest iz ${REVISION} (${PLATFORM}) ..."
docker build --platform "${PLATFORM}" \
  --label "org.opencontainers.image.revision=$(git rev-parse HEAD)" \
  --label "org.opencontainers.image.created=$(date -u +%Y-%m-%dT%H:%M:%SZ)" \
  -t "${REPO}:latest" .

if [[ "${PUSH}" == 1 ]]; then
  echo "==> Objava v Docker Hub ..."
  docker push "${REPO}:latest"
fi

if [[ "${DEPLOY}" == 1 ]]; then
  [[ -f .env.deploy ]] || { echo ".env.deploy ne obstaja — deploy v Dokployu preskočen." >&2; exit 0; }
  set -a; source .env.deploy; set +a
  APP_ID="${DOKPLOY_APP_ID:-GS7xJr_T3WHfDUfE8h2C7}"

  echo "==> Deploy v Dokployu (${APP_ID}) ..."
  curl -fsS -X POST "${DOKPLOY_URL}/api/application.deploy" \
    -H "x-api-key: ${DOKPLOY_API_KEY}" \
    -H "Content-Type: application/json" \
    -d "{\"applicationId\":\"${APP_ID}\"}" >/dev/null
fi

echo "==> Končano: ${REPO}:latest (${REVISION})"
