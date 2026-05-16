// Script de migration Truffle pour le contrat MedicalAppointments
// Ce script est exécuté via `truffle migrate` pour déployer le contrat sur Ganache

const MedicalAppointments = artifacts.require("MedicalAppointments");

module.exports = function (deployer) {
  deployer.deploy(MedicalAppointments);
};
