import React, { useState } from "react";
import CreateSlotForm from "./CreateSlotForm";
import DoctorSlotList from "./DoctorSlotList";
import { truncateAddress } from "../utils/web3Utils";
import "./DoctorDashboard.css";

function DoctorDashboard({ contract, account, userProfile }) {
  const [activeTab, setActiveTab] = useState("slots");
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const handleSlotCreated = () => {
    setActiveTab("slots");
    setRefreshTrigger((prev) => prev + 1);
  };

  const tabs = [
    { key: "slots",  label: "🗓️  Mes créneaux" },
    { key: "create", label: "✦  Créer un créneau" },
  ];

  return (
    <div className="dashboard-welcome fade-in">
      {/* Bannière de bienvenue */}
      <div className="welcome-banner">
        <div className="welcome-avatar">🩺</div>
        <div className="welcome-text">
          <h2>Dr. {userProfile.name}</h2>
          <p>{userProfile.specialty} · {truncateAddress(account)}</p>
        </div>
        <div className="profile-stats" style={{ marginTop: 0, flex: "0 0 auto" }}>
          <div className="stat-card">
            <div className="stat-value">{userProfile.totalSlots}</div>
            <div className="stat-label">Créneaux créés</div>
          </div>
        </div>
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
        {activeTab === "create" && (
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">✦ Nouveau créneau de consultation</h3>
              <p className="card-subtitle">Définissez la date, la durée et le tarif de votre disponibilité</p>
            </div>
            <CreateSlotForm
              contract={contract}
              account={account}
              onSlotCreated={handleSlotCreated}
            />
          </div>
        )}
        {activeTab === "slots" && (
          <DoctorSlotList
            contract={contract}
            account={account}
            refreshTrigger={refreshTrigger}
          />
        )}
      </div>
    </div>
  );
}

export default DoctorDashboard;
