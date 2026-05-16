import React, { useState } from "react";
import "./RegisterPage.css";

function RegisterPage({ contract, account, onRegistered }) {
  const [regType, setRegType] = useState("patient");
  const [regName, setRegName] = useState("");
  const [regSpecialty, setRegSpecialty] = useState("");
  const [registering, setRegistering] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!contract || !account) return;

    if (!regName.trim()) {
      setMessage({ type: "danger", text: "Veuillez entrer votre nom complet." });
      return;
    }
    if (regType === "doctor" && !regSpecialty.trim()) {
      setMessage({ type: "danger", text: "Veuillez entrer votre spécialité médicale." });
      return;
    }

    setRegistering(true);
    setMessage({ type: "", text: "" });

    try {
      // type:'0x0' force le mode Legacy — contourne le conflit EIP-1559 entre MetaMask et Ganache
      const txOptions = { from: account, type: "0x0", gas: "300000" };
      if (!account) throw new Error("Aucun compte MetaMask connecté.");

      if (regType === "doctor") {
        await contract.methods
          .registerDoctor(regName.trim(), regSpecialty.trim())
          .send(txOptions);
      } else {
        await contract.methods
          .registerPatient(regName.trim())
          .send(txOptions);
      }

      setMessage({
        type: "success",
        text: `Inscription réussie en tant que ${regType === "doctor" ? "médecin" : "patient"} !`,
      });

      if (onRegistered) onRegistered();
    } catch (err) {
      console.error("Erreur inscription:", err);
      setMessage({
        type: "danger",
        text: "Erreur lors de l'inscription. Confirmez la transaction dans MetaMask.",
      });
    } finally {
      setRegistering(false);
    }
  };

  return (
    <div className="card register-section fade-in">
      <div className="card-header" style={{ textAlign: "center" }}>
        <h3 className="card-title">✦ Inscription</h3>
        <p className="card-subtitle">Choisissez votre rôle pour accéder à la plateforme</p>
      </div>

      {/* Sélecteur de rôle */}
      <div className="role-selector">
        <div
          className={`role-option ${regType === "doctor" ? "selected" : ""}`}
          onClick={() => setRegType("doctor")}
        >
          <span className="role-icon">🩺</span>
          <span className="role-name">Médecin</span>
          <span className="role-desc">Créer et gérer des créneaux de consultation</span>
        </div>
        <div
          className={`role-option ${regType === "patient" ? "selected" : ""}`}
          onClick={() => setRegType("patient")}
        >
          <span className="role-icon">✦</span>
          <span className="role-name">Patient</span>
          <span className="role-desc">Réserver des rendez-vous médicaux</span>
        </div>
      </div>

      {/* Formulaire */}
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label className="form-label" htmlFor="reg-name">Nom complet</label>
          <input
            id="reg-name"
            type="text"
            className="form-input"
            placeholder={regType === "doctor" ? "Ex : Dr. Alami Mohammed" : "Ex : Yassine Moustakim"}
            value={regName}
            onChange={(e) => setRegName(e.target.value)}
            disabled={registering}
          />
        </div>

        {regType === "doctor" && (
          <div className="form-group">
            <label className="form-label" htmlFor="reg-specialty">Spécialité médicale</label>
            <input
              id="reg-specialty"
              type="text"
              className="form-input"
              placeholder="Ex : Cardiologie, Dermatologie, Médecine Générale..."
              value={regSpecialty}
              onChange={(e) => setRegSpecialty(e.target.value)}
              disabled={registering}
            />
          </div>
        )}

        {message.text && (
          <div className={`alert alert-${message.type} mb-md`}>
            {message.type === "success" ? "✓" : "⚠"} {message.text}
          </div>
        )}

        <button
          type="submit"
          className="btn btn-primary btn-lg btn-block"
          disabled={registering || !contract}
        >
          {registering
            ? "Transaction en cours..."
            : `S'inscrire en tant que ${regType === "doctor" ? "Médecin" : "Patient"}`}
        </button>
      </form>
    </div>
  );
}

export default RegisterPage;
