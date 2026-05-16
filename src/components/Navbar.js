import React from "react";
import { truncateAddress } from "../utils/web3Utils";
import "./Navbar.css";

function Navbar({ account, role, userProfile, onChangeAccount }) {
  return (
    <header className="app-header">
      <div className="header-content">
        <div className="header-brand">
          <span className="brand-icon">⚕️</span>
          <h1>Rendez-vous <span>Médicaux</span></h1>
        </div>

        <div className="header-account">
          {role !== "none" && userProfile && (
            <span className={`header-role-badge ${role}`}>
              {role === "doctor" ? `🩺 ${userProfile.name}` : `✦ ${userProfile.name}`}
            </span>
          )}
          {account && (
            <div
              className="account-chip"
              onClick={onChangeAccount}
              style={{ cursor: "pointer" }}
              title="Changer de compte MetaMask"
            >
              <span className="account-dot"></span>
              {truncateAddress(account)}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

export default Navbar;
