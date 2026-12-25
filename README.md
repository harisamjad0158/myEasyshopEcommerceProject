# EasyShop on Azure

An online shop built with Next.js and MongoDB, together with what it takes to ship it on Azure: a Jenkins pipeline with security gates, Terraform for the infrastructure, Ansible for the build server and hardened Kubernetes manifests for AKS.

You can run the shop on your own machine with Docker. No Azure account is needed for that.

![EasyShop home page](docs/images/home.webp)

**Contents:** [Architecture](#architecture) · [Run it locally](#run-it-locally) · [What it looks like](#what-it-looks-like) · [Tests](#tests) · [Deploy to Azure](#deploy-to-azure) · [Pipeline](#pipeline) · [Security](#security) · [Troubleshooting](#troubleshooting) · [Clean up](#clean-up)

## Architecture

![Architecture diagram](docs/images/architecture.svg)

Solid lines are in this repository. Dashed orange lines are planned.

1. A push to GitHub is built by Jenkins, which scans, lints and tests the code before it builds the image.
2. The image has to pass a runtime check and a Trivy scan. After a manual approval it goes to Azure Container Registry (ACR).
3. The Kustomize manifests deploy two app pods and a MongoDB replica set member to Azure Kubernetes Service (AKS).
4. Pods read their secrets from Azure Key Vault through the CSI driver and workload identity.

### Project status

| Part | Status |
| --- | --- |
| Shop, Docker image, local stack | Working and tested |
| Terraform for AKS, ACR, Key Vault and networks | In the repo; earlier deployed to Azure, since scheduled for removal |
| Jenkins pipeline and Ansible roles | In the repo; no complete run is recorded here |
| Kubernetes manifests | In the repo; they render cleanly, full acceptance test on AKS still open |
| Public ingress, domain and TLS | Not built, the shop is reached with `kubectl port-forward` |
| Argo CD, Prometheus, Grafana | Planned, only the namespaces exist |

### Tech stack

| Area | Tools |
| --- | --- |
| Application | Next.js 16, React 19, TypeScript, Tailwind CSS, Redux Toolkit |
| Data | MongoDB 8 with transactions, Mongoose |
| CI and security | Jenkins, Gitleaks, npm audit, ESLint, Vitest, Trivy, CycloneDX SBOM |
| Platform | Docker (distroless), AKS with Cilium, ACR, Key Vault, Workload Identity |
| Infrastructure as code | Terraform, Ansible, Kustomize |

### Repository layout

```text
src/                        Next.js pages, API routes, components and business logic
public/                     Product photos and icons
tests/                      Unit, integration and browser tests
scripts/catalog/            Product importers
kubernetes/                 foundation, secrets, database, application
infrastructure/terraform/   bootstrap (state storage), environments/dev, modules
infrastructure/ansible/     Jenkins server, Docker and scanners
Jenkinsfile                 CI pipeline
```

## Run it locally

You need Git, Docker Desktop (or Docker Engine with Compose v2) and Node.js 24.

> These steps are for a machine that doesn't run EasyShop yet. They use port 3000 and the Compose project `easyshop-azure`. If you already have that stack, use `scripts/local/Start-EasyShop.ps1` instead.

**1. Get the code**

```bash
git clone https://github.com/harisamjad0158/myEasyshopEcommerceProject.git
cd myEasyshopEcommerceProject
npm ci
```

**2. Create `.env.local`**

Linux, macOS or Git Bash:

```bash
cat > .env.local <<EOF
JWT_SECRET=$(openssl rand -base64 48)
NEXTAUTH_URL=http://localhost:3000
NEXT_PUBLIC_API_URL=http://localhost:3000/api
INTERNAL_API_URL=http://127.0.0.1:3000/api
EOF
```

PowerShell:

```powershell
$secret = node -p "require('crypto').randomBytes(48).toString('base64')"
[IO.File]::WriteAllLines("$PWD\.env.local", @(
  "JWT_SECRET=$secret"
  "NEXTAUTH_URL=http://localhost:3000"
  "NEXT_PUBLIC_API_URL=http://localhost:3000/api"
  "INTERNAL_API_URL=http://127.0.0.1:3000/api"
))
```

**3. Build and start**

```bash
docker compose -f compose.yaml up -d --build
docker compose -f compose.yaml ps
```

Keep the `-f compose.yaml`. Without it, Compose also loads `compose.override.yaml`, which expects a prepared MongoDB image, key file and login.

**4. Load the products**

```bash
docker compose -f compose.yaml cp tests/fixtures/demo-products.json mongodb:/tmp/products.json
docker compose -f compose.yaml exec mongodb mongoimport --db easyshop --collection products --jsonArray --file /tmp/products.json
```

Then run the three importers. In Git Bash, run `export MSYS_NO_PATHCONV=1` first.

```bash
docker run --rm --network easyshop-azure_easyshop-network -e "MONGODB_URI=mongodb://mongodb:27017/easyshop?replicaSet=rs0" -v "${PWD}:/work" -w /work node:24-slim node scripts/catalog/import-electronics.mjs --apply
docker run --rm --network easyshop-azure_easyshop-network -e "MONGODB_URI=mongodb://mongodb:27017/easyshop?replicaSet=rs0" -v "${PWD}:/work" -w /work node:24-slim node scripts/catalog/import-gadgets.mjs --apply
docker run --rm --network easyshop-azure_easyshop-network -e "MONGODB_URI=mongodb://mongodb:27017/easyshop?replicaSet=rs0" -v "${PWD}:/work" -w /work node:24-slim node scripts/catalog/import-lifestyle.mjs --apply
```

Leave out `--apply` to see what would change without writing anything.

**5. Check it**

```bash
curl http://localhost:3000/api/health
```

```json
{"status":"healthy","service":"easyshop"}
```

Open http://localhost:3000. You should have 234 products. Register an account to place an order with cash on delivery.

PayPal and Google sign-in are optional and stay hidden without credentials. See [PayPal setup](docs/paypal-setup.md) and [Google sign-in setup](docs/google-oauth-setup.md).

## What it looks like

**Mobiles and electronics, with filters**

![Electronics shop](docs/images/electronics.webp)

**Product page with storage, colour and image zoom**

![Product page](docs/images/product.webp)

**German version**

![German home page](docs/images/home-german.webp)

**On a phone**

![Home, gadgets and product page on a phone](docs/images/mobile.webp)

Prices, stock and ratings are demonstration values.

## Tests

```bash
npm run typecheck
npm run lint
npm test
npm audit --audit-level=high
```

Results from 25 December 2026:

| Suite | Passed |
| --- | --- |
| Unit | 1,072 of 1,072 |
| Integration | 39 of 39 |
| Browser (Playwright, 360 to 1920 px) | 115 of 115 |

Integration and browser tests create accounts and orders, so don't point them at a shop with real data. Integration tests against a running local stack:

```bash
INTEGRATION_BASE_URL=http://127.0.0.1:3000 node --test tests/integration/live-auth.integration.mjs
INTEGRATION_BASE_URL=http://127.0.0.1:3000 node --test tests/integration/live-commerce.integration.mjs
```

The browser tests also need a PayPal stand-in. [start-isolated-stack.sh](tests/e2e/support/start-isolated-stack.sh) starts that setup and lists what it needs.

## Deploy to Azure

> These steps create paid resources: an AKS node, a virtual machine, a registry and storage. See [Clean up](#clean-up) when you're done.

You need the Azure CLI, Terraform 1.17.3 or later, kubectl, kubelogin and an Azure subscription where you may assign roles. The commands are for Bash.

### 1. Sign in

```bash
az login
az account set --subscription "<subscription-id>"
export TF_VAR_subscription_id=$(az account show --query id -o tsv)
```

### 2. Create the Terraform state storage

```bash
cd infrastructure/terraform/bootstrap
terraform init
terraform plan -out bootstrap.tfplan
terraform apply bootstrap.tfplan
terraform output storage_account_name
```

Put that name into `storage_account_name` in `infrastructure/terraform/environments/dev/backend.tf`.

### 3. Create the platform

```bash
cd ../environments/dev
ssh-keygen -t ed25519 -f ~/.ssh/easyshop-jenkins
az vm image list --publisher Canonical --offer ubuntu-24_04-lts --sku server --location eastus --all --query "[-1].version" -o tsv

MY_IP=$(curl -s https://api.ipify.org)
cat > dev.tfvars <<EOF
acr_name                   = "<globally unique, letters and digits>"
key_vault_name             = "<globally unique, 3 to 24 characters>"
acr_publisher_principal_id = "$(az ad signed-in-user show --query id -o tsv)"
aks_authorized_ip_ranges   = ["$MY_IP/32"]
admin_ssh_cidr             = "$MY_IP/32"
jenkins_ssh_public_key     = "$(cat ~/.ssh/easyshop-jenkins.pub)"
jenkins_image_version      = "<version from the command above>"
EOF

terraform init
terraform validate
terraform plan -var-file=dev.tfvars -out dev.tfplan
terraform apply dev.tfplan
```

Git ignores `*.tfvars`, `*.tfplan` and state files. Keep it that way.

### 4. Replace the environment values

The files below contain the names and IDs of the original environment. Change them to yours.

| File | Value |
| --- | --- |
| `Jenkinsfile` | `ACR_NAME`, `ACR_LOGIN_SERVER`, `AZURE_CLIENT_ID` (Jenkins identity) |
| `kubernetes/foundation/service-accounts.yaml` and `mongodb-workload-identity-patch.yaml` | Client and tenant IDs |
| `kubernetes/secrets/*.yaml` | Client ID, tenant ID, Key Vault name |
| `kubernetes/application/deployment.yaml` | App image and digest |
| `kubernetes/database/statefulset.yaml` | MongoDB image and digest (used twice) |

Look up the IDs:

```bash
az identity list --query "[].{name:name, clientId:clientId}" -o table
az account show --query tenantId -o tsv
```

### 5. Store the secrets in Key Vault

```bash
cd ../../../..
KV=<key-vault-name>
APP_PASSWORD=$(openssl rand -hex 24)
DB_HOST=easyshop-mongodb-0.easyshop-mongodb-headless.easyshop.svc.cluster.local

az keyvault secret set --vault-name $KV --name easyshop-jwt-secret --value "$(openssl rand -hex 48)" -o none
az keyvault secret set --vault-name $KV --name mongodb-root-password --value "$(openssl rand -hex 24)" -o none
az keyvault secret set --vault-name $KV --name mongodb-app-password --value "$APP_PASSWORD" -o none
az keyvault secret set --vault-name $KV --name mongodb-replica-keyfile --value "$(openssl rand -base64 756 | tr -d '\n')" -o none
az keyvault secret set --vault-name $KV --name easyshop-mongodb-uri --value "mongodb://easyshop_app:$APP_PASSWORD@$DB_HOST:27017/easyshop?replicaSet=rs0&authSource=easyshop" -o none
unset APP_PASSWORD
```

### 6. Push the images

Jenkins publishes the app image (see [Pipeline](#pipeline)). To do it by hand, along with the MongoDB image:

```bash
ACR=<acr-name>
TAG=$(git rev-parse --short=12 HEAD)
az acr login --name $ACR

docker build --platform linux/amd64 -t $ACR.azurecr.io/easyshop/app:$TAG .
docker push $ACR.azurecr.io/easyshop/app:$TAG
docker build --platform linux/amd64 -f Dockerfile.mongodb.r2 -t $ACR.azurecr.io/easyshop/mongodb:$TAG .
docker push $ACR.azurecr.io/easyshop/mongodb:$TAG

az acr repository show --name $ACR --image easyshop/app:$TAG --query digest -o tsv
az acr repository show --name $ACR --image easyshop/mongodb:$TAG --query digest -o tsv
```

Put both digests into the manifests from step 4.

### 7. Deploy to AKS

```bash
az aks get-credentials --resource-group rg-easyshop-azure --name aks-easyshop
kubelogin convert-kubeconfig -l azurecli
kubectl get nodes

kubectl apply -k kubernetes/foundation
kubectl apply -k kubernetes/secrets
kubectl apply -k kubernetes/database
kubectl get pods -n easyshop
```

When `easyshop-mongodb-0` is running (it isn't ready yet), create the replica set and the two database users. Do this once:

```bash
kubectl exec -i -n easyshop easyshop-mongodb-0 -c mongodb -- mongosh --quiet <<'EOF'
rs.initiate({ _id: "rs0", members: [{ _id: 0, host: "easyshop-mongodb-0.easyshop-mongodb-headless.easyshop.svc.cluster.local:27017" }] });
while (!db.hello().isWritablePrimary) sleep(500);
const read = (name) => fs.readFileSync(`/mnt/secrets/${name}`, "utf8").trim();
const admin = db.getSiblingDB("admin");
admin.createUser({ user: "root", pwd: read("mongodb-root-password"), roles: ["root"] });
admin.auth("root", read("mongodb-root-password"));
db.getSiblingDB("easyshop").createUser({ user: "easyshop_app", pwd: read("mongodb-app-password"), roles: [{ role: "readWrite", db: "easyshop" }] });
EOF
```

Then start the shop:

```bash
kubectl rollout status statefulset/easyshop-mongodb -n easyshop
kubectl apply -k kubernetes/application
kubectl rollout status deployment/easyshop-app -n easyshop
kubectl port-forward -n easyshop service/easyshop-app 3000:3000
```

Open http://localhost:3000. The database starts empty: the product importers refuse cloud databases on purpose.

## Pipeline

### Set up the Jenkins server

```bash
terraform -chdir=infrastructure/terraform/environments/dev output -raw jenkins_public_ip
ssh -i ~/.ssh/easyshop-jenkins -L 8080:127.0.0.1:8080 jenkinsadmin@<jenkins-ip>
```

On the server:

```bash
sudo apt-get update && sudo apt-get install -y git ansible
git clone https://github.com/harisamjad0158/myEasyshopEcommerceProject.git
cd myEasyshopEcommerceProject/infrastructure/ansible

ansible-playbook playbooks/site.yml
ansible-playbook playbooks/jenkins.yml
ansible-playbook playbooks/ci-tools.yml
ansible-playbook playbooks/security-scanners.yml
bash scripts/configure-rootless-docker.sh
bash scripts/verify-ci-preflight.sh

sudo cat /var/lib/jenkins/secrets/initialAdminPassword
```

Jenkins listens on the server's loopback address only. With the SSH session above open, go to http://localhost:8080.

### Create the job

1. Install the suggested plugins, plus JUnit and Timestamper if they are missing.
2. Create a **Pipeline** job, choose **Pipeline script from SCM**, and enter this repository, branch `main` and script path `Jenkinsfile`.
3. Run it. Tick `PUBLISH_IMAGE` to push the image to ACR. Jenkins then asks for approval first.

### Stages

| Stage | Stops the build when |
| --- | --- |
| Secret scanning | Gitleaks finds a secret in the Git history |
| Dependency audit | npm reports a high or critical issue |
| Lint and type check | ESLint or TypeScript reports an error |
| Unit tests | A test fails |
| Image build and runtime check | The image doesn't run as user 1001 on a read-only file system |
| Trivy scan | The image has a HIGH or CRITICAL vulnerability, or contains a secret |
| SBOM | The CycloneDX file can't be created |
| Push and verify | Nobody approves, or the digest in ACR can't be confirmed |

> The Trivy stage currently fails: the base image contains CVE-2026-146838 (HIGH, glibc). No fix had been published at the last scan on 23 December 2026. Update the base image digest in the `Dockerfile` once there is one.

## Security

- On AKS, the shop and MongoDB run without root, on a read-only file system and with all Linux capabilities dropped. The local MongoDB container still starts as root.
- The `easyshop` namespace enforces the `restricted` pod security standard and denies network traffic by default.
- AKS uses Entra ID with Azure RBAC, and local cluster accounts are disabled. Pods sign in with workload identity.
- The app sets a content security policy with a nonce per request and limits repeated failed sign-ins.
- Prices, stock and order totals are calculated on the server. Orders run in database transactions.

Known gaps: Key Vault and the Terraform state storage have no network restrictions yet. Close them before you use this for anything beyond a lab. Details are in the [latest audit](reports/audit-2026-12-23/README.md).

## Troubleshooting

| Problem | What to do |
| --- | --- |
| `port is already allocated` | Another program uses port 3000. Stop it, or change the port in `compose.yaml` |
| `MongoDB connection required` | You left out `-f compose.yaml` |
| The shop shows no products | Repeat step 4 of the local setup |
| `JWT_SECRET must contain at least 32 bytes` | Recreate `.env.local`, then run `docker compose -f compose.yaml up -d` |
| App container is unhealthy | `docker compose -f compose.yaml logs app` |
| Pod stays in `ContainerCreating` | `kubectl describe pod -n easyshop <pod>`; usually a wrong client ID or Key Vault name |
| `ImagePullBackOff` | Check the registry name and digest in the manifest |
| `kubectl` times out | Your IP address changed. Update `aks_authorized_ip_ranges` and apply Terraform again |

## Clean up

Local stack:

```bash
docker compose -f compose.yaml down
```

This keeps the database. Adding `-v` deletes it, including all orders and accounts.

Azure (deletes the cluster, the registry and the database disk):

```bash
terraform -chdir=infrastructure/terraform/environments/dev destroy -var-file=dev.tfvars
```

Key Vault has purge protection, so its name can't be reused for 7 days.

## Credits and license

Based on [tws-e-commerce-app](https://github.com/LondheShubham153/tws-e-commerce-app) by LondheShubham153 and adapted for Azure. Released under the [MIT License](LICENSE).
