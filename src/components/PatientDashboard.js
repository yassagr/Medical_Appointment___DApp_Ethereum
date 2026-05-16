import React, { useState } from "react";
import AvailableSlots from "./AvailableSlots";
import MyAppointments from "./MyAppointments";
import { truncateAddress } from "../utils/web3Utils";
import "./PatientDashboard.css";

function PatientDashboard({ contract, account, userProfile }) {
  const [activeTab, setActiveTab] = useState("available");
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const handleRefresh = () => setRefreshTrigger((prev) => prev + 1);

  const tabs = [
    { key: "available", label: "🌿  Créneaux disponibles" },
    { key: "myrdv",     label: "🗓️  Mes rendez-vous" },
  ];

  return (
    <div className="dashboard-welcome fade-in">
      {/* Bannière */}
      <div className="welcome-banner">
        <div className="welcome-avatar">✦</div>
        <div className="welcome-text">
          <h2>{userProfile.name}</h2>
          <p>Espace Patient · {truncateAddress(account)}</p>
        </div>
        <button
          className="btn btn-ghost btn-sm"
          onClick={handleRefresh}
          style={{ marginLeft: "auto", flexShrink: 0 }}
        >
          ↻ Rafraîchir
        </button>
      </div>

      {/* Onglets */}
      <div className="dashboard-tabs">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            className={`tab-btn ${activeTab === tab.key ? "active" : ""}`}
            onClick={() => setActiveTab(tab.key)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Contenu */}
      <div className="tab-content fade-in" key={activeTab}>
        {activeTab === "available" && (
          <AvailableSlots
            contract={contract}
            account={account}
            refreshTrigger={refreshTrigger}
          />
        )}
        {activeTab === "myrdv" && (
          <MyAppointments
            contract={contract}
            account={account}
            refreshTrigger={refreshTrigger}
          />
        )}
      </div>
    </div>
  );
}

export default PatientDashboard;
