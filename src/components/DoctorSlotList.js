import React, { useState, useEffect, useCallback } from "react";
import AppointmentCard from "./AppointmentCard";
import "./DoctorSlotList.css";

/**
 * Liste des créneaux du médecin avec filtres par statut
 */
function DoctorSlotList({ contract, account, refreshTrigger }) {
  const [slots, setSlots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(null);
  const [filter, setFilter] = useState("all");
  const [message, setMessage] = useState({ type: "", text: "" });

  const loadSlots = useCallback(async () => {
    if (!contract || !account) return;
    setLoading(true);
    try {
      const slotIds = await contract.methods.getDoctorSlots(account).call();
      const slotDetails = await Promise.all(
        slotIds.map(async (id) => {
          const appt = await contract.methods.getAppointment(Number(id)).call();
          // Charger le nom du patient si réservé
          let patientName = "";
          const patientAddr = appt.patient;
          const empty = !patientAddr || patientAddr === "0x0000000000000000000000000000000000000000";
          if (!empty && Number(appt.status) === 1) {
            try {
              const pProfile = await contract.methods.getPatientProfile(patientAddr).call();
              patientName = pProfile.name;
            } catch { /* patient may not exist */ }
          }
          return { ...appt, patientName };
        })
      );
      slotDetails.sort((a, b) => Number(b.timestamp) - Number(a.timestamp));
      setSlots(slotDetails);
    } catch (err) {
      console.error("Erreur chargement créneaux:", err);
    } finally {
      setLoading(false);
    }
  }, [contract, account]);

  useEffect(() => {
    loadSlots();
  }, [loadSlots, refreshTrigger]);

  const handleCancel = async (appointmentId) => {
    setActionLoading(appointmentId);
    setMessage({ type: "", text: "" });
    try {
      // type:'0x0' force le mode Legacy — contourne le conflit EIP-1559 entre MetaMask et Ganache
      if (!account) throw new Error("Aucun compte MetaMask connecté.");
      await contract.methods.cancelSlot(appointmentId).send({ from: account, type: "0x0", gas: "200000" });
      setMessage({ type: "success", text: `Créneau #${appointmentId} annulé avec succès.` });
      await loadSlots();
    } catch (err) {
      console.error("Erreur annulation:", err);
      setMessage({ type: "danger", text: "Erreur lors de l'annulation." });
    } finally {
      setActionLoading(null);
    }
  };

  const handleComplete = async (appointmentId) => {
    setActionLoading(appointmentId);
    setMessage({ type: "", text: "" });
    try {
      // type:'0x0' force le mode Legacy — contourne le conflit EIP-1559 entre MetaMask et Ganache
      if (!account) throw new Error("Aucun compte MetaMask connecté.");
      await contract.methods.completeAppointment(appointmentId).send({ from: account, type: "0x0", gas: "200000" });
      setMessage({ type: "success", text: `RDV #${appointmentId} terminé. Paiement reçu !` });
      await loadSlots();
    } catch (err) {
      console.error("Erreur complétion:", err);
      setMessage({ type: "danger", text: "Erreur lors de la complétion." });
    } finally {
      setActionLoading(null);
    }
  };

  const counts = {
    all: slots.length,
    0: slots.filter((s) => Number(s.status) === 0).length,
    1: slots.filter((s) => Number(s.status) === 1).length,
    2: slots.filter((s) => Number(s.status) === 2).length,
    3: slots.filter((s) => Number(s.status) === 3).length,
  };

  const filteredSlots = slots.filter((s) => {
    if (filter === "all") return true;
    return Number(s.status) === Number(filter);
  });

  if (loading) {
    return (
      <div className="text-center text-secondary" style={{ padding: "2rem" }}>
        <div className="loading-spinner" style={{ margin: "0 auto 1rem", width: 32, height: 32 }}></div>
        Chargement des créneaux...
      </div>
    );
  }

  return (
    <div className="doctor-slot-list fade-in">
      {/* Filtres par statut */}
      <div className="slot-filters">
        {[
          { key: "all", label: "Tous" },
          { key: "0", label: "Disponibles" },
          { key: "1", label: "Réservés" },
          { key: "2", label: "Terminés" },
          { key: "3", label: "Annulés" },
        ].map((f) => (
          <button
            key={f.key}
            className={`btn btn-sm ${filter === f.key ? "btn-primary" : "btn-outline"}`}
            onClick={() => setFilter(f.key)}
          >
            {f.label} ({counts[f.key]})
          </button>
        ))}
      </div>

      {/* Message feedback */}
      {message.text && (
        <div className={`alert alert-${message.type}`} style={{ marginBottom: "1rem" }}>
          {message.text}
        </div>
      )}

      {/* Liste ou état vide */}
      {filteredSlots.length === 0 ? (
        <div className="empty-state">
          <span className="empty-icon">📋</span>
          <p>Aucun créneau dans cette catégorie.</p>
        </div>
      ) : (
        <div className="slots-grid">
          {filteredSlots.map((slot) => (
            <AppointmentCard
              key={Number(slot.id)}
              appointment={slot}
              role="doctor"
              onCancel={handleCancel}
              onComplete={handleComplete}
              actionLoading={actionLoading}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default DoctorSlotList;
