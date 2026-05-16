// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

/// @title MedicalAppointments — Gestion Décentralisée des Rendez-vous Médicaux
/// @author Projet Rendez-vous Médicaux
/// @notice Ce contrat permet aux médecins de publier des créneaux de consultation
///         et aux patients de les réserver de manière décentralisée sur Ethereum.
/// @dev Aucune donnée médicale sensible n'est stockée en clair sur la blockchain.

contract MedicalAppointments {

    // =========================================================================
    //                          VARIABLES D'ÉTAT
    // =========================================================================

    /// @notice Adresse du déployeur (administrateur du contrat)
    address public owner;

    /// @notice Indicateur de pause du contrat (pattern Pausable)
    bool public paused;

    /// @notice Compteur auto-incrémenté pour générer les IDs de rendez-vous
    uint256 public appointmentCount;

    /// @notice Liste de toutes les adresses de médecins enregistrés
    address[] public doctorAddresses;

    // =========================================================================
    //                          ÉNUMÉRATIONS
    // =========================================================================

    /// @notice Statut d'un rendez-vous
    enum AppointmentStatus {
        Available,   // 0 — Créneau ouvert, pas encore réservé
        Booked,      // 1 — Réservé par un patient
        Completed,   // 2 — Consultation terminée (paiement libéré au médecin)
        Cancelled    // 3 — Annulé (par médecin ou patient)
    }

    // =========================================================================
    //                          STRUCTURES
    // =========================================================================

    /// @notice Profil d'un médecin
    struct Doctor {
        address walletAddress;   // Adresse Ethereum du médecin
        string  name;            // Nom complet (ex: "Dr. Alami")
        string  specialty;       // Spécialité (ex: "Cardiologie")
        bool    isRegistered;    // Statut d'inscription
        uint256 totalSlots;      // Nombre total de créneaux créés
    }

    /// @notice Profil d'un patient
    struct Patient {
        address walletAddress;   // Adresse Ethereum du patient
        string  name;            // Nom complet (ex: "Yassine M.")
        bool    isRegistered;    // Statut d'inscription
    }

    /// @notice Données d'un rendez-vous / créneau de consultation
    struct Appointment {
        uint256 id;              // Identifiant unique
        address doctor;          // Adresse du médecin
        address patient;         // Adresse du patient (address(0) si libre)
        uint256 timestamp;       // Date/heure du créneau (timestamp UNIX)
        uint256 duration;        // Durée en minutes (30, 45, 60...)
        uint256 fee;             // Prix en Wei (0 = gratuit)
        AppointmentStatus status; // Statut actuel du RDV
        string  reasonHash;      // Hash/code du motif (jamais de données médicales en clair)
    }

    // =========================================================================
    //                          MAPPINGS
    // =========================================================================

    /// @notice Profils des médecins indexés par adresse
    mapping(address => Doctor) public doctors;

    /// @notice Profils des patients indexés par adresse
    mapping(address => Patient) public patients;

    /// @notice Tous les rendez-vous indexés par ID
    mapping(uint256 => Appointment) public appointments;

    /// @dev Liste des IDs de rendez-vous par médecin (privé)
    mapping(address => uint256[]) private doctorAppointmentIds;

    /// @dev Liste des IDs de rendez-vous par patient (privé)
    mapping(address => uint256[]) private patientAppointmentIds;

    // =========================================================================
    //                          ÉVÉNEMENTS
    // =========================================================================

    /// @notice Émis lors de l'inscription d'un médecin
    event DoctorRegistered(address indexed doctor, string name, string specialty);

    /// @notice Émis lors de l'inscription d'un patient
    event PatientRegistered(address indexed patient, string name);

    /// @notice Émis lors de la création d'un créneau de consultation
    event SlotCreated(
        uint256 indexed appointmentId,
        address indexed doctor,
        uint256 timestamp,
        uint256 fee
    );

    /// @notice Émis lors de la réservation d'un rendez-vous
    event AppointmentBooked(
        uint256 indexed appointmentId,
        address indexed patient,
        address indexed doctor
    );

    /// @notice Émis lors de l'annulation d'un rendez-vous
    event AppointmentCancelled(uint256 indexed appointmentId, address cancelledBy);

    /// @notice Émis lorsqu'un rendez-vous est marqué comme terminé
    event AppointmentCompleted(uint256 indexed appointmentId);

    /// @notice Émis lors de la mise en pause ou reprise du contrat
    event ContractPaused(bool isPaused);

    /// @notice Émis lors de la révocation d'un médecin par l'admin
    event DoctorRevoked(address indexed doctor);

    // =========================================================================
    //                          MODIFIERS
    // =========================================================================

    /// @notice Restreint l'accès au propriétaire du contrat
    modifier onlyOwner() {
        require(msg.sender == owner, "Seul le proprietaire peut appeler cette fonction");
        _;
    }

    /// @notice Restreint l'accès aux médecins enregistrés
    modifier onlyDoctor() {
        require(doctors[msg.sender].isRegistered, "Vous n'etes pas enregistre comme medecin");
        _;
    }

    /// @notice Restreint l'accès aux patients enregistrés
    modifier onlyPatient() {
        require(patients[msg.sender].isRegistered, "Vous n'etes pas enregistre comme patient");
        _;
    }

    /// @notice Empêche l'exécution si le contrat est en pause
    modifier whenNotPaused() {
        require(!paused, "Le contrat est actuellement en pause");
        _;
    }

    // =========================================================================
    //                          CONSTRUCTEUR
    // =========================================================================

    /// @notice Initialise le contrat avec le déployeur comme propriétaire
    constructor() {
        owner = msg.sender;
        paused = false;
        appointmentCount = 0;
    }

    // =========================================================================
    //                    FONCTIONS D'ADMINISTRATION (Owner)
    // =========================================================================

    /// @notice Active ou désactive la pause du contrat (arrêt d'urgence)
    /// @dev Seul le owner peut appeler cette fonction
    function togglePause() public onlyOwner {
        paused = !paused;
        emit ContractPaused(paused);
    }

    /// @notice Révoque un médecin frauduleux — ses créneaux restent visibles
    ///         mais il ne pourra plus en créer de nouveaux
    /// @param _doctor Adresse du médecin à révoquer
    function revokeDoctor(address _doctor) public onlyOwner {
        require(doctors[_doctor].isRegistered, "Cette adresse n'est pas un medecin enregistre");
        doctors[_doctor].isRegistered = false;
        emit DoctorRevoked(_doctor);
    }

    // =========================================================================
    //                    FONCTIONS D'INSCRIPTION
    // =========================================================================

    /// @notice Inscription en tant que médecin
    /// @param _name Nom complet du médecin
    /// @param _specialty Spécialité médicale
    function registerDoctor(string memory _name, string memory _specialty) public whenNotPaused {
        require(!doctors[msg.sender].isRegistered, "Vous etes deja enregistre comme medecin");
        require(!patients[msg.sender].isRegistered, "Vous etes deja enregistre comme patient");
        require(bytes(_name).length > 0, "Le nom ne peut pas etre vide");
        require(bytes(_specialty).length > 0, "La specialite ne peut pas etre vide");

        doctors[msg.sender] = Doctor({
            walletAddress: msg.sender,
            name: _name,
            specialty: _specialty,
            isRegistered: true,
            totalSlots: 0
        });

        doctorAddresses.push(msg.sender);

        emit DoctorRegistered(msg.sender, _name, _specialty);
    }

    /// @notice Inscription en tant que patient
    /// @param _name Nom complet du patient
    function registerPatient(string memory _name) public whenNotPaused {
        require(!patients[msg.sender].isRegistered, "Vous etes deja enregistre comme patient");
        require(!doctors[msg.sender].isRegistered, "Vous etes deja enregistre comme medecin");
        require(bytes(_name).length > 0, "Le nom ne peut pas etre vide");

        patients[msg.sender] = Patient({
            walletAddress: msg.sender,
            name: _name,
            isRegistered: true
        });

        emit PatientRegistered(msg.sender, _name);
    }

    // =========================================================================
    //                    FONCTIONS DE RÔLE & PROFIL
    // =========================================================================

    /// @notice Retourne le rôle d'une adresse donnée
    /// @param _user Adresse à vérifier
    /// @return "doctor", "patient" ou "none"
    function getRole(address _user) public view returns (string memory) {
        if (doctors[_user].isRegistered) {
            return "doctor";
        }
        if (patients[_user].isRegistered) {
            return "patient";
        }
        return "none";
    }

    /// @notice Récupère le profil complet d'un médecin
    /// @param _doctor Adresse du médecin
    /// @return Struct Doctor
    function getDoctorProfile(address _doctor) public view returns (Doctor memory) {
        require(doctors[_doctor].isRegistered, "Medecin non trouve");
        return doctors[_doctor];
    }

    /// @notice Récupère le profil complet d'un patient
    /// @param _patient Adresse du patient
    /// @return Struct Patient
    function getPatientProfile(address _patient) public view returns (Patient memory) {
        require(patients[_patient].isRegistered, "Patient non trouve");
        return patients[_patient];
    }

    // =========================================================================
    //                    GESTION DES CRÉNEAUX (Médecin)
    // =========================================================================

    /// @notice Crée un nouveau créneau de consultation
    /// @param _timestamp Date/heure du créneau (timestamp UNIX, doit être futur)
    /// @param _duration Durée de la consultation en minutes
    /// @param _fee Prix en Wei (0 pour un créneau gratuit)
    function createSlot(
        uint256 _timestamp,
        uint256 _duration,
        uint256 _fee
    ) public onlyDoctor whenNotPaused {
        require(_timestamp > block.timestamp, "Le creneau doit etre dans le futur");
        require(_duration > 0, "La duree doit etre superieure a 0 minutes");

        appointmentCount++;

        appointments[appointmentCount] = Appointment({
            id: appointmentCount,
            doctor: msg.sender,
            patient: address(0),       // Pas encore de patient
            timestamp: _timestamp,
            duration: _duration,
            fee: _fee,                 // 0 = gratuit, sinon prix en Wei
            status: AppointmentStatus.Available,
            reasonHash: ""             // Sera rempli lors de la réservation
        });

        doctorAppointmentIds[msg.sender].push(appointmentCount);
        doctors[msg.sender].totalSlots++;

        emit SlotCreated(appointmentCount, msg.sender, _timestamp, _fee);
    }

    /// @notice Annule un créneau — rembourse le patient si déjà réservé
    /// @param _appointmentId ID du créneau à annuler
    /// @dev Utilise le pattern Checks-Effects-Interactions pour prévenir le reentrancy
    function cancelSlot(uint256 _appointmentId) public onlyDoctor whenNotPaused {
        Appointment storage appt = appointments[_appointmentId];

        require(appt.id != 0, "Rendez-vous inexistant");
        require(appt.doctor == msg.sender, "Ce n'est pas votre creneau");
        require(
            appt.status == AppointmentStatus.Available ||
            appt.status == AppointmentStatus.Booked,
            "Ce creneau ne peut pas etre annule"
        );

        // Si le créneau était réservé par un patient, le rembourser
        if (appt.status == AppointmentStatus.Booked && appt.patient != address(0)) {
            address patientAddr = appt.patient;
            uint256 refundAmount = appt.fee;

            // ── Checks-Effects-Interactions ──
            // 1. Effects : modifier l'état AVANT le transfert
            appt.status = AppointmentStatus.Cancelled;

            // 2. Interactions : transférer les fonds
            if (refundAmount > 0) {
                (bool success, ) = payable(patientAddr).call{value: refundAmount}("");
                require(success, "Echec du remboursement au patient");
            }
        } else {
            // Créneau libre → simple annulation
            appt.status = AppointmentStatus.Cancelled;
        }

        emit AppointmentCancelled(_appointmentId, msg.sender);
    }

    /// @notice Marque un rendez-vous comme terminé et libère le paiement au médecin
    /// @param _appointmentId ID du rendez-vous à compléter
    /// @dev Le paiement (fee) est transféré du contrat vers le médecin
    function completeAppointment(uint256 _appointmentId) public onlyDoctor whenNotPaused {
        Appointment storage appt = appointments[_appointmentId];

        require(appt.id != 0, "Rendez-vous inexistant");
        require(appt.doctor == msg.sender, "Ce n'est pas votre rendez-vous");
        require(appt.status == AppointmentStatus.Booked, "Seul un rendez-vous reserve peut etre complete");

        uint256 payment = appt.fee;

        // ── Checks-Effects-Interactions ──
        // 1. Effects : modifier l'état AVANT le transfert
        appt.status = AppointmentStatus.Completed;

        // 2. Interactions : transférer le paiement au médecin
        if (payment > 0) {
            (bool success, ) = payable(msg.sender).call{value: payment}("");
            require(success, "Echec du transfert du paiement au medecin");
        }

        emit AppointmentCompleted(_appointmentId);
    }

    // =========================================================================
    //                    PRISE DE RENDEZ-VOUS (Patient)
    // =========================================================================

    /// @notice Réserve un créneau disponible — le patient envoie le fee en Wei
    /// @param _appointmentId ID du créneau à réserver
    /// @param _reasonHash Code/hash du motif de consultation (pas de données sensibles)
    function bookAppointment(
        uint256 _appointmentId,
        string memory _reasonHash
    ) public payable onlyPatient whenNotPaused {
        Appointment storage appt = appointments[_appointmentId];

        require(appt.id != 0, "Rendez-vous inexistant");
        require(appt.status == AppointmentStatus.Available, "Ce creneau n'est pas disponible");
        require(appt.timestamp > block.timestamp, "Ce creneau est deja passe");
        require(msg.value == appt.fee, "Le montant envoye ne correspond pas au prix du creneau");

        // Mettre à jour le rendez-vous
        appt.patient = msg.sender;
        appt.status = AppointmentStatus.Booked;
        appt.reasonHash = _reasonHash;

        // Ajouter à la liste des RDV du patient
        patientAppointmentIds[msg.sender].push(_appointmentId);

        emit AppointmentBooked(_appointmentId, msg.sender, appt.doctor);
    }

    /// @notice Annule une réservation — remboursement total si avant la date du RDV
    /// @param _appointmentId ID du rendez-vous à annuler
    /// @dev Politique : remboursement total systématique si annulé avant la date
    function cancelBooking(uint256 _appointmentId) public onlyPatient whenNotPaused {
        Appointment storage appt = appointments[_appointmentId];

        require(appt.id != 0, "Rendez-vous inexistant");
        require(appt.patient == msg.sender, "Ce n'est pas votre rendez-vous");
        require(appt.status == AppointmentStatus.Booked, "Ce rendez-vous ne peut pas etre annule");
        require(appt.timestamp > block.timestamp, "Le rendez-vous est deja passe, annulation impossible");

        uint256 refundAmount = appt.fee;

        // ── Checks-Effects-Interactions ──
        // 1. Effects : modifier l'état AVANT le transfert
        appt.status = AppointmentStatus.Cancelled;
        appt.patient = address(0);
        appt.reasonHash = "";

        // 2. Interactions : rembourser le patient
        if (refundAmount > 0) {
            (bool success, ) = payable(msg.sender).call{value: refundAmount}("");
            require(success, "Echec du remboursement");
        }

        emit AppointmentCancelled(_appointmentId, msg.sender);
    }

    // =========================================================================
    //                    FONCTIONS DE CONSULTATION (View)
    // =========================================================================

    /// @notice Récupère les détails complets d'un rendez-vous par son ID
    /// @param _id ID du rendez-vous
    /// @return Struct Appointment complète
    function getAppointment(uint256 _id) public view returns (Appointment memory) {
        require(_id > 0 && _id <= appointmentCount, "ID de rendez-vous invalide");
        return appointments[_id];
    }

    /// @notice Récupère la liste des IDs de créneaux d'un médecin
    /// @param _doctor Adresse du médecin
    /// @return Tableau d'IDs
    function getDoctorSlots(address _doctor) public view returns (uint256[] memory) {
        return doctorAppointmentIds[_doctor];
    }

    /// @notice Récupère la liste des IDs de rendez-vous d'un patient
    /// @param _patient Adresse du patient
    /// @return Tableau d'IDs
    function getPatientAppointments(address _patient) public view returns (uint256[] memory) {
        return patientAppointmentIds[_patient];
    }

    /// @notice Récupère la liste de toutes les adresses de médecins enregistrés
    /// @return Tableau d'adresses
    function getAllDoctors() public view returns (address[] memory) {
        return doctorAddresses;
    }

    /// @notice Récupère le nombre total de médecins enregistrés
    /// @return Nombre de médecins
    function getDoctorCount() public view returns (uint256) {
        return doctorAddresses.length;
    }

    /// @notice Récupère les IDs des créneaux disponibles d'un médecin donné
    /// @param _doctor Adresse du médecin
    /// @return Tableau d'IDs des créneaux avec statut Available
    function getAvailableSlotsByDoctor(address _doctor) public view returns (uint256[] memory) {
        uint256[] memory allSlots = doctorAppointmentIds[_doctor];

        // Premier passage : compter les créneaux disponibles
        uint256 count = 0;
        for (uint256 i = 0; i < allSlots.length; i++) {
            if (appointments[allSlots[i]].status == AppointmentStatus.Available &&
                appointments[allSlots[i]].timestamp > block.timestamp) {
                count++;
            }
        }

        // Second passage : remplir le tableau résultat
        uint256[] memory available = new uint256[](count);
        uint256 index = 0;
        for (uint256 i = 0; i < allSlots.length; i++) {
            if (appointments[allSlots[i]].status == AppointmentStatus.Available &&
                appointments[allSlots[i]].timestamp > block.timestamp) {
                available[index] = allSlots[i];
                index++;
            }
        }

        return available;
    }

    /// @notice Récupère tous les créneaux disponibles de tous les médecins
    /// @return Tableau d'IDs des créneaux disponibles (tous médecins confondus)
    function getAllAvailableSlots() public view returns (uint256[] memory) {
        // Premier passage : compter tous les créneaux disponibles
        uint256 count = 0;
        for (uint256 i = 1; i <= appointmentCount; i++) {
            if (appointments[i].status == AppointmentStatus.Available &&
                appointments[i].timestamp > block.timestamp) {
                count++;
            }
        }

        // Second passage : remplir le tableau résultat
        uint256[] memory available = new uint256[](count);
        uint256 index = 0;
        for (uint256 i = 1; i <= appointmentCount; i++) {
            if (appointments[i].status == AppointmentStatus.Available &&
                appointments[i].timestamp > block.timestamp) {
                available[index] = i;
                index++;
            }
        }

        return available;
    }
}
