// Configuration Truffle — Projet "Rendez-vous Médicaux"
// Documentation : https://trufflesuite.com/docs/truffle/reference/configuration/

module.exports = {
  // Les artefacts compilés (ABI + bytecode) sont placés dans src/contracts/
  // pour être directement importables par React via : import Contract from "./contracts/MedicalAppointments.json"
  contracts_build_directory: "./src/contracts",

  networks: {
    // Réseau de développement local — Ganache
    development: {
      host: "127.0.0.1",     // Adresse locale
      port: 8545,            // Port par défaut de Ganache (GUI ou CLI)
      network_id: "*",       // Accepte tout ID de réseau
    },
  },

  // Configuration du compilateur Solidity
  compilers: {
    solc: {
      version: "0.8.0",      // Version du compilateur (compatible avec pragma ^0.8.0)
      settings: {
        optimizer: {
          enabled: false,     // Pas d'optimisation nécessaire en dev
          runs: 200,
        },
      },
    },
  },
};
