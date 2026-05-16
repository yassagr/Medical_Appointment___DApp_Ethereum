import React from "react";
import { truncateAddress } from "../utils/web3Utils";
import "./Footer.css";

function Footer({ networkId, contractAddress }) {
  return (
    <footer className="app-footer">
      <div className="footer-content">
        <div className="footer-brand">
          <span>⚕️</span>
          <span>Rendez-vous Médicaux</span>
        </div>
        <div className="footer-meta">
          <span className="footer-item">
            <span className="footer-dot"></span>
            Ganache Local
          </span>
          <span className="footer-item">Chain ID: {networkId || "—"}</span>
          <span className="footer-item">
            Contrat: {contractAddress ? truncateAddress(contractAddress) : "Non déployé"}
          </span>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
