// ============================================================
// APP.JS — Composant racine de l'application
// Rendez-vous Médicaux — DApp Ethereum
//
// Gère : Connexion MetaMask, switch réseau automatique,
// chargement du contrat, changement de compte dynamique,
// détection du rôle, et routage vers le bon dashboard
// ============================================================

import React, { useEffect, useState, useCallback } from "react";
import Web3 from "web3";
import MedicalAppointmentsABI from "./contracts/MedicalAppointments.json";
import { truncateAddress } from "./utils/web3Utils";

import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import RegisterPage from "./components/RegisterPage";
import DoctorDashboard from "./components/DoctorDashboard";
import PatientDashboard from "./components/PatientDashboard";

import "./App.css";

function App() {
  const [web3, setWeb3] = useState(null);
  const [account, setAccount] = useState("");
  const [contract, setContract] = useState(null);
  const [networkId, setNetworkId] = useState(null);
  const [role, setRole] = useState("none");
  const [userProfile, setUserProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // ================================================================
  // DÉTECTION DU RÔLE
  // ================================================================
  const detectRole = useCallback(async (contractInstance, userAccount) => {
    try {
      const userRole = await contractInstance.methods.getRole(userAccount).call();
      setRole(userRole);

      if (userRole === "doctor") {
        const profile = await contractInstance.methods
          .getDoctorProfile(userAccount).call();
        setUserProfile({
          name: profile.name,
          specialty: profile.specialty,
          totalSlots: Number(profile.totalSlots),
        });
      } else if (userRole === "patient") {
        const profile = await contractInstance.methods
          .getPatientProfile(userAccount).call();
        setUserProfile({ name: profile.name });
      } else {
        setUserProfile(null);
      }
    } catch (err) {
      console.error("Erreur détection rôle:", err);
      setRole("none");
      setUserProfile(null);
    }
  }, []);

  // ================================================================
  // SWITCH AUTOMATIQUE VERS GANACHE (Chain ID: 1337)
  // ================================================================
  const ensureGanacheNetwork = useCallback(async () => {
    const GANACHE_CHAIN_ID = "0x539"; // 1337 en hexadécimal
    const currentChainId = await window.ethereum.request({ method: "eth_chainId" });

    if (currentChainId === GANACHE_CHAIN_ID) return;

    try {
      await window.ethereum.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: GANACHE_CHAIN_ID }],
      });
    } catch (switchError) {
      if (switchError.code === 4902) {
        await window.ethereum.request({
          method: "wallet_addEthereumChain",
          params: [{
            chainId: GANACHE_CHAIN_ID,
            chainName: "Ganache Local",
            nativeCurrency: { name: "Ethereum", symbol: "ETH", decimals: 18 },
            rpcUrls: ["http://127.0.0.1:8545"],
          }],
        });
      } else {
        throw new Error(
          "Vous devez accepter le changement de réseau dans MetaMask pour utiliser cette application."
        );
      }
    }
  }, []);

  // ================================================================
  // CHARGEMENT BLOCKCHAIN
  // ================================================================
  const loadBlockchainData = useCallback(async () => {
    try {
      setError("");

      if (!window.ethereum) {
        setLoading(false);
        return;
      }

      await window.ethereum.request({ method: "eth_requestAccounts" });
      await ensureGanacheNetwork();

      const web3Instance = new Web3(window.ethereum);
      setWeb3(web3Instance);

      const accounts = await web3Instance.eth.getAccounts();
      const currentAccount = accounts[0];
      if (!currentAccount) throw new Error("Aucun compte MetaMask trouvé.");
      setAccount(currentAccount);

      const chainId = Number(await web3Instance.eth.getChainId());
      setNetworkId(chainId);

      let deployedNetwork = MedicalAppointmentsABI.networks[chainId];
      if (!deployedNetwork) {
        const networkKeys = Object.keys(MedicalAppointmentsABI.networks);
        if (networkKeys.length > 0) {
          const latestNetworkId = Math.max(...networkKeys.map(Number));
          deployedNetwork = MedicalAppointmentsABI.networks[latestNetworkId];
        }
      }

      if (!deployedNetwork) {
        setError(
          "Contrat non déployé sur ce réseau. Vérifiez que Ganache est lancé " +
          "et exécutez : npx truffle migrate --reset"
        );
        setLoading(false);
        return;
      }

      const contractInstance = new web3Instance.eth.Contract(
        MedicalAppointmentsABI.abi,
        deployedNetwork.address
      );
      setContract(contractInstance);

      await detectRole(contractInstance, currentAccount);
      setLoading(false);
    } catch (err) {
      console.error("Erreur de connexion blockchain:", err);
      const message = err?.message?.includes("Vous devez accepter")
        ? err.message
        : "Erreur de connexion. Vérifiez MetaMask et Ganache.";
      setError(message);
      setLoading(false);
    }
  }, [detectRole, ensureGanacheNetwork]);

  useEffect(() => {
    loadBlockchainData();
  }, [loadBlockchainData]);

  // ================================================================
  // CHANGEMENT DE COMPTE DYNAMIQUE (sans rechargement de page)
  // ================================================================
  useEffect(() => {
    if (!window.ethereum) return;

    const handleAccountsChanged = async (accounts) => {
      if (accounts.length === 0) {
        setAccount("");
        setRole("none");
        setUserProfile(null);
        setContract(null);
        setError("MetaMask est verrouillé ou déconnecté.");
        return;
      }

      // Au lieu de mettre à jour partiellement l'état (ce qui peut causer des bugs Web3),
      // on réinitialise proprement toute l'instance Web3 sans rafraîchir la page Web.
      setLoading(true);
      await loadBlockchainData();
    };

    const handleChainChanged = () => window.location.reload();

    window.ethereum.on("accountsChanged", handleAccountsChanged);
    window.ethereum.on("chainChanged", handleChainChanged);

    return () => {
      window.ethereum.removeListener("accountsChanged", handleAccountsChanged);
      window.ethereum.removeListener("chainChanged", handleChainChanged);
    };
  }, [loadBlockchainData]);

  // ================================================================
  // FORCER LE CHANGEMENT DE COMPTE MANUELLEMENT VIA METAMASK
  // ================================================================
  const requestAccountChange = async () => {
    try {
      await window.ethereum.request({
        method: "wallet_requestPermissions",
        params: [{ eth_accounts: {} }],
      });
      // MetaMask va automatiquement déclencher l'événement "accountsChanged" 
      // intercepté par le useEffect ci-dessus.
    } catch (err) {
      console.error("Changement de compte annulé :", err);
    }
  };

  // Callback après inscription réussie
  const handleRegistered = async () => {
    if (contract && account) {
      setLoading(true);
      await detectRole(contract, account);
      setLoading(false);
    }
  };

  // ================================================================
  // RENDU
  // ================================================================

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="loading-spinner"></div>
        <p className="loading-text">Connexion à la blockchain...</p>
      </div>
    );
  }

  if (!web3) {
    return (
      <div className="metamask-required">
        <span className="icon">🦊</span>
        <h2>MetaMask Requis</h2>
        <p>
          Cette application nécessite MetaMask pour interagir avec la blockchain.
          Installez-le depuis{" "}
          <a href="https://metamask.io" target="_blank" rel="noopener noreferrer">
            metamask.io
          </a>{" "}
          puis rafraîchissez cette page.
        </p>
        <button className="btn btn-primary btn-lg" onClick={() => window.location.reload()}>
          Rafraîchir la page
        </button>
      </div>
    );
  }

  return (
    <div className="app">
      <Navbar
        account={account}
        role={role}
        userProfile={userProfile}
        onChangeAccount={requestAccountChange}
      />

      <main className="app-main">
        {error && (
          <div className="alert alert-danger mb-lg fade-in">
            ⚠ {error}
          </div>
        )}

        {/* Statut de connexion — visible uniquement quand non inscrit */}
        {role === "none" && !error && (
          <div className="card connection-status mb-lg fade-in">
            <div className="card-header">
              <h3 className="card-title">✦ Blockchain Connectée</h3>
              <p className="card-subtitle">Wallet connecté au réseau local Ganache</p>
            </div>
            <div className="status-grid">
              <div className="status-item">
                <span className="status-label">Compte</span>
                <span className="status-value">{truncateAddress(account)}</span>
              </div>
              <div className="status-item">
                <span className="status-label">Chain ID</span>
                <span className="status-value">{networkId}</span>
              </div>
              <div className="status-item">
                <span className="status-label">Rôle</span>
                <span className="status-value non-mono" style={{ color: "var(--c-beige-muted)" }}>
                  Non inscrit
                </span>
              </div>
              <div className="status-item">
                <span className="status-label">Contrat</span>
                <span className="status-value">
                  {contract ? truncateAddress(contract.options.address) : "—"}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Page d'inscription */}
        {role === "none" && !error && (
          <RegisterPage
            contract={contract}
            account={account}
            onRegistered={handleRegistered}
          />
        )}

        {/* Dashboard Médecin */}
        {role === "doctor" && userProfile && (
          <DoctorDashboard
            contract={contract}
            account={account}
            userProfile={userProfile}
          />
        )}

        {/* Dashboard Patient */}
        {role === "patient" && userProfile && (
          <PatientDashboard
            contract={contract}
            account={account}
            userProfile={userProfile}
          />
        )}
      </main>

      <Footer
        networkId={networkId}
        contractAddress={contract ? contract.options.address : null}
      />
    </div>
  );
}

export default App;
