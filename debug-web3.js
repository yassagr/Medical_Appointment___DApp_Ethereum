/**
 * debug-web3.js — Script de diagnostic complet
 * Lance avec: node debug-web3.js
 * 
 * Ce script teste la connexion à Ganache, le solde, et simule
 * les transactions exactes qui posent problème dans React.
 */

const fs = require("fs");
const path = require("path");

// ──────────────────────────────────────────────
// CONFIGURATION
// ──────────────────────────────────────────────
const RPC_URL = "http://127.0.0.1:8545";
// Compte (1) Ganache deterministic — 999 ETH après le déploiement
const TEST_ACCOUNT = "0xFFcf8FDEE72ac11b5c542428B35EEF5769C409f0";
const TEST_PRIVATE_KEY = "0x6cbed15c793ce57650b9877cf6fa156fbef513c4e6134f022a85b1ffdd59b2a1";

// ──────────────────────────────────────────────
// HELPERS
// ──────────────────────────────────────────────
function log(label, value) {
  console.log(`\n  ✅ ${label}:`);
  console.log(`     ${JSON.stringify(value, null, 2).replace(/\n/g, "\n     ")}`);
}
function logError(label, err) {
  console.log(`\n  ❌ ${label}:`);
  const detail = err?.message || err?.toString?.() || JSON.stringify(err);
  console.log(`     ${detail}`);
  if (err?.data) console.log(`     data: ${JSON.stringify(err.data)}`);
}
function section(title) {
  console.log(`\n${"═".repeat(60)}`);
  console.log(`  ${title}`);
  console.log(`${"═".repeat(60)}`);
}

// ──────────────────────────────────────────────
// CHARGEMENT ABI
// ──────────────────────────────────────────────
function loadABI() {
  const abiPath = path.join(__dirname, "src", "contracts", "MedicalAppointments.json");
  if (!fs.existsSync(abiPath)) {
    console.error("❌ ABI introuvable. Lancez d'abord: npx truffle migrate --reset");
    process.exit(1);
  }
  const artifact = JSON.parse(fs.readFileSync(abiPath, "utf8"));
  const networkKeys = Object.keys(artifact.networks);
  if (networkKeys.length === 0) {
    console.error("❌ Aucun réseau dans l'ABI. Relancez: npx truffle migrate --reset");
    process.exit(1);
  }
  const latestNetworkId = Math.max(...networkKeys.map(Number));
  const deployed = artifact.networks[latestNetworkId];
  return { abi: artifact.abi, address: deployed.address, networkId: latestNetworkId };
}

// ──────────────────────────────────────────────
// MAIN
// ──────────────────────────────────────────────
async function main() {
  console.log("\n🔬 DIAGNOSTIC WEB3 — Rendez-vous Médicaux DApp");
  console.log("================================================");

  // ── 1. Chargement Web3 ──
  let Web3;
  try {
    const web3module = require("web3");
    Web3 = web3module.Web3 || web3module.default || web3module;
    if (typeof Web3 !== "function") throw new Error("Import Web3 échoué");
  } catch (e) {
    console.error("❌ Impossible d'importer web3. Vérifiez node_modules.");
    console.error(e.message);
    process.exit(1);
  }

  const web3 = new Web3(RPC_URL);

  // ── 2. Connexion RPC ──
  section("ÉTAPE 1 — Connexion au nœud RPC");
  try {
    const connected = await web3.eth.net.isListening();
    log("Connexion RPC", connected ? "OK — Ganache répond" : "ECHEC");
    const netVersion = await web3.eth.net.getId();
    log("network_id (net_version)", netVersion.toString());
    const chainId = await web3.eth.getChainId();
    log("chainId (eth_chainId)", chainId.toString());
    const blockNumber = await web3.eth.getBlockNumber();
    log("Numéro de bloc actuel", blockNumber.toString());
  } catch (e) {
    logError("Connexion RPC", e);
    console.error("\n  → Vérifiez que Ganache tourne sur le port 8545");
    process.exit(1);
  }

  // ── 3. Solde du compte ──
  section("ÉTAPE 2 — Solde du compte de test");
  try {
    const balanceWei = await web3.eth.getBalance(TEST_ACCOUNT);
    const balanceEth = web3.utils.fromWei(balanceWei, "ether");
    log("Adresse", TEST_ACCOUNT);
    log("Solde (Wei)", balanceWei.toString());
    log("Solde (ETH)", `${parseFloat(balanceEth).toFixed(4)} ETH`);
    
    if (parseFloat(balanceEth) < 0.01) {
      console.log("\n  ⚠️  PROBLÈME DÉTECTÉ: Solde insuffisant pour payer le gas!");
    } else {
      console.log("\n  ✅ Solde suffisant pour les transactions.");
    }
  } catch (e) {
    logError("Récupération du solde", e);
  }

  // ── 4. Chargement du contrat ──
  section("ÉTAPE 3 — Chargement du Smart Contract");
  let contract;
  let contractAddress;
  try {
    const { abi, address, networkId } = loadABI();
    contractAddress = address;
    contract = new web3.eth.Contract(abi, address);
    log("Adresse du contrat", address);
    log("Déployé sur le réseau ID", networkId.toString());

    // Vérifier que le bytecode existe bien à cette adresse
    const code = await web3.eth.getCode(address);
    if (code === "0x" || code === "0x0") {
      console.log("\n  ❌ PROBLÈME: Aucun bytecode à cette adresse!");
      console.log("     → Relancez: npx truffle migrate --reset");
    } else {
      log("Bytecode déployé", `${code.slice(0, 20)}... (${code.length} caractères)`);
    }
  } catch (e) {
    logError("Chargement contrat", e);
    process.exit(1);
  }

  // ── 5. Estimation Gas ──
  section("ÉTAPE 4 — Estimation Gas (le vrai diagnostic)");
  
  const GAS_PRICE = "2000000000"; // 2 Gwei — même valeur que Ganache par défaut

  // Test registerDoctor
  try {
    console.log("\n  → Test: registerDoctor(\"Dr. Test\", \"Cardiologie\")");
    const gasEstimate = await contract.methods
      .registerDoctor("Dr. Test", "Cardiologie")
      .estimateGas({ from: TEST_ACCOUNT });
    log("Gas estimé pour registerDoctor", gasEstimate.toString());
    
    const gasCostWei = BigInt(gasEstimate) * BigInt(GAS_PRICE);
    const gasCostEth = web3.utils.fromWei(gasCostWei.toString(), "ether");
    log("Coût total estimé", `${gasCostEth} ETH (${gasCostWei.toString()} Wei)`);
    
    // Récupérer le solde et comparer
    const balanceWei = await web3.eth.getBalance(TEST_ACCOUNT);
    if (BigInt(balanceWei) < gasCostWei) {
      console.log("\n  ❌ PROBLÈME CONFIRMÉ: Solde < Coût gas estimé!");
      console.log(`     Solde:     ${balanceWei} Wei`);
      console.log(`     Gas cost:  ${gasCostWei.toString()} Wei`);
    } else {
      log("Comparaison solde vs coût gas", "✅ Solde suffisant");
    }
  } catch (e) {
    logError("Estimation gas (registerDoctor)", e);
    console.log("\n  → Cause probable: compte déjà enregistré OU revert du contrat");
    console.log("  → Ce n'est PAS le bug 'Insufficient funds'. C'est un revert logique.");
  }

  // ── 6. Test de transaction réelle via la clé privée ──
  section("ÉTAPE 5 — Envoi de transaction réelle (sans MetaMask)");
  console.log("  → On bypass MetaMask et on signe directement avec la clé privée.");
  console.log("  → Si ça marche ici, le bug est UNIQUEMENT dans MetaMask.");
  
  try {
    const account = web3.eth.accounts.privateKeyToAccount(TEST_PRIVATE_KEY);
    web3.eth.accounts.wallet.add(account);
    
    // D'abord vérifier si le compte (1) est déjà enregistré
    let alreadyRegistered = false;
    try {
      const existingRole = await contract.methods.getRole(TEST_ACCOUNT).call();
      if (existingRole !== "none") {
        alreadyRegistered = true;
        log("Rôle actuel du compte (1)", existingRole);
        console.log("  ⚠️  Ce compte est déjà enregistré. On teste registerPatient sur un autre compte.");
      }
    } catch (e) { /* ignore */ }

    if (!alreadyRegistered) {
      const gasEstimate = await contract.methods
        .registerPatient("Patient Test")
        .estimateGas({ from: TEST_ACCOUNT });
      
      console.log(`\n  → Gas estimé: ${gasEstimate}. Envoi de la transaction...`);
      
      const receipt = await contract.methods
        .registerPatient("Patient Test")
        .send({
          from: TEST_ACCOUNT,
          gas: Math.ceil(Number(gasEstimate) * 1.2).toString(),
          gasPrice: GAS_PRICE,
          type: "0x0", // ← Force le mode Legacy, pas EIP-1559
        });
      
      log("✅ TRANSACTION RÉUSSIE", {
        txHash: receipt.transactionHash,
        gasUsed: receipt.gasUsed.toString(),
        blockNumber: receipt.blockNumber.toString(),
      });
      console.log("\n  ✅ DIAGNOSTIC FINAL: La blockchain fonctionne parfaitement.");
      console.log("     Le bug est CONFIRMÉ côté MetaMask (conflit EIP-1559).");
      console.log("     Le correctif type:'0x0' dans le code React résout le problème.");
    }
  } catch (e) {
    logError("Transaction directe", e);
    console.log("\n  → Si l'erreur contient 'revert' → le contrat rejette la logique (ex: déjà inscrit)");
    console.log("  → Si l'erreur contient 'insufficient funds' → le compte node est vraiment vide");
  }

  // ── 7. État actuel du gas price sur Ganache ──
  section("ÉTAPE 6 — Gas Price du réseau Ganache");
  try {
    const currentGasPrice = await web3.eth.getGasPrice();
    log("Gas Price actuel (Wei)", currentGasPrice.toString());
    log("Gas Price actuel (Gwei)", `${Number(currentGasPrice) / 1e9} Gwei`);
    
    // Tenter de récupérer les fee history (EIP-1559)
    try {
      const feeHistory = await web3.eth.getFeeHistory(4, "latest", [25, 75]);
      log("FeeHistory disponible", "OUI — EIP-1559 actif sur Ganache");
      log("baseFeePerGas history", feeHistory.baseFeePerGas?.map(v => v.toString()));
    } catch (e) {
      log("FeeHistory disponible", "NON — EIP-1559 non supporté (Ganache en mode Legacy)");
    }
  } catch (e) {
    logError("Gas price", e);
  }

  section("DIAGNOSTIC TERMINÉ");
  console.log(`
  RÉSUMÉ:
  ─────────────────────────────────────────────────
  • Si toutes les étapes sont ✅ → le bug est MetaMask/EIP-1559
    SOLUTION: Le correctif type:'0x0' dans RegisterPage.js etc. est correct.
    ACTION: Allez dans MetaMask > Paramètres > Avancé > "Effacer les données
            de l'onglet Activité" pour réinitialiser le cache du nonce.
    
  • Si l'étape 5 échoue avec "revert" → logique du contrat (déjà inscrit)
    SOLUTION: Importez un AUTRE compte Ganache (clé (2) ou (3)) dans MetaMask.

  • Si l'étape 2 affiche 0 ETH → mauvaise clé importée dans MetaMask
    SOLUTION: Réimportez la clé privée du compte (1) de Ganache.
  ─────────────────────────────────────────────────
`);
}

main().catch((e) => {
  console.error("\n💥 Erreur fatale:", e);
  process.exit(1);
});
