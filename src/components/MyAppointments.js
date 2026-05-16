import React, { useState, useEffect, useCallback } from "react";
import AppointmentCard from "./AppointmentCard";
import "./MyAppointments.css";

/**
 * Historique des rendez-vous du patient
 */
function MyAppointments({ contract, account, refreshTrigger }) {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(null);
  const [filter, setFilter] = useState("all");
  const [message, setMessage] = useState({ type: "", text: "" });

  const loadAppointments = useCallback(async () => {
    if (!contract || !account) return;
    setLoading(true);
    try {
      const apptIds = await contract.methods.getPatientAppointments(account).call();
      const details = await Promise.all(
        apptIds.map(async (id) => {
          const appt = await contract.methods.getAppointment(Number(id)).call();
          let doctorProfile = { name: "Inconnu", specialty: "—" };
          try {
            const doc = await contract.methods.getDoctorProfile(appt.doctor).call();
            doctorProfile = { name: doc.name, specialty: doc.specialty };
          } catch { /* doctor may not exist */ }
          return { ...appt, doctorProfile };
        })
      );
      details.sort((a, b) => Number(b.timestamp) - Number(a.timestamp));
      setAppointments(details);
    } catch (err) {
      console.error("Erreur chargement RDV:", err);
    } finally {
      setLoading(false);
    }
  }, [contract, account]);

  useEffect(() => {
    loadAppointments();
  }, [loadAppointments, refreshTrigger]);

  const handleCancel = async (appointmentId) => {
    setActionLoading(appointmentId);
    setMessage({ type: "", text: "" });
    try {
      // type:'0x0' force le mode Legacy — contourne le conflit EIP-1559 entre MetaMask et Ganache
      if (!account) throw new Error("Aucun compte MetaMask connecté.");
      await contract.methods.cancelBooking(appointmentId).send({ from: account, type: "0x0", gas: "200000" });
      setMessage({ type: "success", text: `RDV #${appointmentId} annulé. Remboursement effectué !` });
      await loadAppointments();
    } catch (err) {
      console.error("Erreur annulation:", err);
      setMessage({ type: "danger", text: "Erreur lors de l'annulation du RDV." });
    } finally {
      setActionLoading(null);
    }
  };

  const counts = {
    all: appointments.length,
    1: appointments.filter((a) => Number(a.status) === 1).length,
    2: appointments.filter((a) => Number(a.status) === 2).length,
    3: appointments.filter((a) => Number(a.status) === 3).length,
  };

  const filtered = appointments.filter((a) => {
    if (filter === "all") return true;
    return Number(a.status) === Number(filter);
  });

  if (loading) {
    return (
      <div className="text-center text-secondary" style={{ padding: "2rem" }}>
        <div className="loading-spinner" style={{ margin: "0 auto 1rem", width: 32, height: 32 }}></div>
        Chargement de vos rendez-vous...
      </div>
    );
  }

  return (
    <div className="my-appointments fade-in">
      {/* Filtres */}
      <div className="slot-filters">
        <button className={`btn btn-sm ${filter === "all" ? "btn-primary" : "btn-outline"}`} onClick={() => setFilter("all")}>
          Tous ({counts.all})
        </button>
        <button className={`btn btn-sm ${filter === "1" ? "btn-primary" : "btn-outline"}`} onClick={() => setFilter("1")}>
          Réservés ({counts[1]})
        </button>
        <button className={`btn btn-sm ${filter === "2" ? "btn-primary" : "btn-outline"}`} onClick={() => setFilter("2")}>
          Terminés ({counts[2]})
        </button>
        <button className={`btn btn-sm ${filter === "3" ? "btn-primary" : "btn-outline"}`} onClick={() => setFilter("3")}>
          Annulés ({counts[3]})
        </button>
      </div>

      {message.text && (
        <div className={`alert alert-${message.type}`} style={{ marginBottom: "1rem" }}>
          {message.text}
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="empty-state">
          <span className="empty-icon">📅</span>
          <p>Aucun rendez-vous dans cette catégorie.</p>
        </div>
      ) : (
        <div className="slots-grid">
          {filtered.map((appt) => (
            <AppointmentCard
              key={Number(appt.id)}
              appointment={appt}
              doctorProfile={appt.doctorProfile}
              role="patient"
              onCancel={handleCancel}
              actionLoading={actionLoading}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default MyAppointments;
