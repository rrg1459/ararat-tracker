'use client'

import { useEffect, useState, useRef } from "react";
import { registerPerson, updatePerson } from "./actions/actions";
import { getRoleBadge } from "./utils/person-role-badge";
import PersonSearch, { filterPeopleBySearch, isPersonSearchActive } from "./components/PersonSearch";
import DatePicker, { registerLocale } from "react-datepicker";
import { format } from "date-fns";
import { UserRoundPlus } from "lucide-react";

import "react-datepicker/dist/react-datepicker.css";
import { es } from "date-fns/locale";

registerLocale("es", es);

interface Person {
  id: string;
  id_number: string | null;
  first_name: string;
  last_name: string;
  home_phone?: string | null;
  cell_phone?: string | null;
  email?: string | null;
  birth_date?: string | null;
  person_type: string;
  address?: string | null;
  city?: string | null;
  invited_by_id?: string | null;
  is_first_time_visitor?: boolean;
  comes_from_another_church?: boolean;
  needs_prayer?: boolean;
  wants_to_be_visited?: boolean;
  wants_bible_studies?: boolean;
  is_new_in_area?: boolean;
  accepted_jesus?: boolean;
  received_holy_spirit?: boolean;
  notes?: string | null;
  attendance_count?: number;
}

export default function PeopleManager({ initialPeople, rangeMember, rangeLeader }: { initialPeople: Person[]; rangeMember?: { min: number; max: number }; rangeLeader?: { min: number; max: number } }) {
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [editingPerson, setEditingPerson] = useState<Person | null>(null);
  const [formVisible, setFormVisible] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [personType, setPersonType] = useState<string>("visitor");
  const [submissionError, setSubmissionError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const formRef = useRef<HTMLFormElement>(null);
  const successTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (successTimeoutRef.current) {
      clearTimeout(successTimeoutRef.current);
    }
  }, []);

  const [checkboxes, setCheckboxes] = useState<Record<string, boolean>>({
    is_first_time_visitor: false,
    comes_from_another_church: false,
    needs_prayer: false,
    wants_to_be_visited: false,
    wants_bible_studies: false,
    is_new_in_area: false,
    accepted_jesus: false,
    received_holy_spirit: false,
  });

  interface PersonFormElements extends HTMLFormControlsCollection {
    id_number: HTMLInputElement;
    first_name: HTMLInputElement;
    last_name: HTMLInputElement;
    home_phone: HTMLInputElement;
    cell_phone: HTMLInputElement;
    email: HTMLInputElement;
    person_type: HTMLSelectElement;
    address: HTMLInputElement;
    city: HTMLInputElement;
    invited_by_id: HTMLSelectElement;
    notes: HTMLTextAreaElement;
  }

  const handleCheckboxChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setCheckboxes((currentCheckboxes) => ({
      ...currentCheckboxes,
      [e.target.name]: e.target.checked,
    }));
  };

  const handlePersonTypeChange = (nextPersonType: string) => {
    setPersonType(nextPersonType);
    if (nextPersonType === "member") {
      setCheckboxes((currentCheckboxes) => ({
        ...currentCheckboxes,
        accepted_jesus: true,
      }));
    }
  };

  const calculateAge = (birthDate: Date | null): number | null => {
    if (!birthDate) {
      return null;
    }

    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDifference = today.getMonth() - birthDate.getMonth();

    if (monthDifference < 0 || (monthDifference === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }

    return age;
  };

  const memberRange = rangeMember ?? { min: 0, max: 120 };
  const leaderRange = rangeLeader ?? { min: 0, max: 120 };

  const getRoleValidationMessage = (): string | null => {
    const age = calculateAge(selectedDate);

    if (age !== null && age > 120) {
      return "No se puede registrar: la edad no puede ser mayor a 120 años.";
    }

    if (personType === "member") {
      const issues: string[] = [];

      if (age === null || age < memberRange.min || age > memberRange.max) {
        issues.push(`debe tener entre ${memberRange.min} y ${memberRange.max} años`);
      }
      if (!checkboxes.accepted_jesus) {
        issues.push("debe haber aceptado a Jesús");
      }
      if (checkboxes.is_first_time_visitor) {
        issues.push("no debe ser visitante por primera vez");
      }
      if (checkboxes.comes_from_another_church) {
        issues.push("no debe venir de otra iglesia");
      }
      if (checkboxes.is_new_in_area) {
        issues.push("no debe ser nuevo en la zona");
      }

      // if (issues.length > 0) {
      //   return `Para ser registrado como Miembro: ${issues.join(", ")}.`;
      // }
    }

    if (personType === "leader") {
      const issues: string[] = [];

      if (age === null || age < leaderRange.min || age > leaderRange.max) {
        issues.push(`debe tener entre ${leaderRange.min} y ${leaderRange.max} años`);
      }
      if (!checkboxes.accepted_jesus) {
        issues.push("debe haber aceptado a Jesús");
      }
      if (!checkboxes.received_holy_spirit) {
        issues.push("debe haber recibido el Espíritu Santo");
      }
      const shouldBeFalseFields = [
        { key: "is_first_time_visitor", label: "ser visitante por primera vez" },
        { key: "comes_from_another_church", label: "venir de otra iglesia" },
        { key: "wants_to_be_visited", label: "desear que lo visiten" },
        { key: "wants_bible_studies", label: "desear estudios bíblicos" },
        { key: "is_new_in_area", label: "ser nuevo en la zona" },
      ] as const;

      shouldBeFalseFields.forEach((field) => {
        if (checkboxes[field.key]) {
          issues.push(`no debe ${field.label.toLowerCase()}`);
        }
      });

      if (issues.length > 0) {
        return `Para ser registrado como Líder: ${issues.join(", ")}.`;
      }
    }

    return null;
  };

  const roleValidationMessage = getRoleValidationMessage();
  const ageLimitValidationMessage = roleValidationMessage?.includes("mayor a 120 años")
    ? roleValidationMessage
    : null;
  const roleRequirementsValidationMessage = ageLimitValidationMessage
    ? null
    : roleValidationMessage;
  const filteredPeople = filterPeopleBySearch(initialPeople, searchTerm);

  async function handleSubmit(formData: FormData) {
    if (roleValidationMessage) {
      return;
    }
    setSubmissionError("");
    clearSuccessMessage();

    if (selectedDate) {
      const dateString = selectedDate.toISOString().split("T")[0];
      formData.set("birth_date", dateString);
    } else {
      formData.set("birth_date", "");
    }

    Object.entries(checkboxes).forEach(([key, value]) => {
      if (value) {
        formData.set(key, "on");
      } else {
        formData.delete(key);
      }
    });

    if (personType === "member") {
      formData.set("accepted_jesus", "on");
    }

    if (checkboxes.is_first_time_visitor) {
      formData.set("first_visit_date", format(new Date(), "yyyy-MM-dd"));
    } else {
      formData.delete("first_visit_date");
    }

    if (editingPerson) {
      setIsUpdating(true);
      try {
        const result = await updatePerson(editingPerson.id, formData);
        if (!result.success) {
          setSubmissionError(result.error);
          return;
        }
        setEditingPerson(null);
      } finally {
        setIsUpdating(false);
      }
    } else {
      const result = await registerPerson(formData);
      if (!result.success) {
        if (result.personCreated) {
          resetForm();
        }
        setSubmissionError(result.error);
        return;
      }
    }

    resetForm();
    setSuccessMessage(editingPerson ? "Datos actualizados" : "Persona agregada");
    successTimeoutRef.current = setTimeout(() => {
      setSuccessMessage("");
      successTimeoutRef.current = null;
    }, 2000);
  }

  function clearSuccessMessage() {
    if (successTimeoutRef.current) {
      clearTimeout(successTimeoutRef.current);
      successTimeoutRef.current = null;
    }
    setSuccessMessage("");
  }

  function handleEditClick(person: Person) {
    clearSuccessMessage();
    setFormVisible(true);
    setEditingPerson(person);

    if (formRef.current) {
      const inputs = formRef.current.elements as PersonFormElements;

      inputs.id_number.value = person.id_number || "";
      inputs.first_name.value = person.first_name;
      inputs.last_name.value = person.last_name;
      inputs.home_phone.value = person.home_phone || "";
      inputs.cell_phone.value = person.cell_phone || "";
      inputs.email.value = person.email || "";
      inputs.person_type.value = person.person_type;
      setPersonType(person.person_type);
      inputs.address.value = person.address || "";
      inputs.city.value = person.city || "";
      inputs.invited_by_id.value = person.invited_by_id || "";
      inputs.notes.value = person.notes || "";

      setCheckboxes({
        is_first_time_visitor: person.is_first_time_visitor || false,
        comes_from_another_church: person.comes_from_another_church || false,
        needs_prayer: person.needs_prayer || false,
        wants_to_be_visited: person.wants_to_be_visited || false,
        wants_bible_studies: person.wants_bible_studies || false,
        is_new_in_area: person.is_new_in_area || false,
        accepted_jesus: person.person_type === "member" || person.accepted_jesus || false,
        received_holy_spirit: person.received_holy_spirit || false,
      });

      if (person.birth_date) {
        setSelectedDate(new Date(person.birth_date.replace(/-/g, '\/')));
      } else {
        setSelectedDate(null);
      }
    }
  }

  function resetForm() {
    formRef.current?.reset();
    setSelectedDate(null);
    setPersonType("visitor");
    setSubmissionError("");
    setCheckboxes({
      is_first_time_visitor: false,
      comes_from_another_church: false,
      needs_prayer: false,
      wants_to_be_visited: false,
      wants_bible_studies: false,
      is_new_in_area: false,
      accepted_jesus: false,
      received_holy_spirit: false,
    });
  }

  function handleCancelEdit() {
    clearSuccessMessage();
    setEditingPerson(null);
    resetForm();
  }

  return (
    <main className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8">

      {/* COLUMNA 1: FORMULARIO */}
      {!editingPerson && !isUpdating && (
        <button
          type="button"
          aria-controls="person-form-section"
          aria-expanded={formVisible}
          onClick={() => setFormVisible((visible) => !visible)}
          className="sm:hidden rounded-md bg-zinc-200 px-4 py-2 font-semibold text-zinc-800 hover:bg-zinc-300 dark:bg-zinc-700 dark:text-zinc-100 dark:hover:bg-zinc-600"
        >
          {formVisible ? "Ocultar registro de nueva persona" : "Mostrar registro de nueva persona"}
        </button>
      )}
      <section id="person-form-section" className={`${formVisible ? "" : "hidden sm:block"} lg:col-span-7 bg-white p-6 rounded-xl shadow-xs border border-zinc-200 dark:bg-zinc-800 dark:border-zinc-700`}>
        <h2 className="text-md sm:text-xl font-bold mb-4 text-zinc-800 dark:text-zinc-200">
          {editingPerson ? `Editando: ${editingPerson.first_name}` : "Registro de Nueva Persona"}
        </h2>

        <form ref={formRef} action={handleSubmit} className="flex flex-col gap-4">
          {submissionError && (
            <p role="alert" className="text-sm font-medium text-red-600 dark:text-red-400">
              {submissionError}
            </p>
          )}

          <div>
            <label className="block text-sm font-bold mb-1 text-amber-600 dark:text-amber-400">
              Cédula de Identidad <span className="font-normal italic text-xs">(Opcional)</span>
            </label>
            <input
              type="text"
              name="id_number"
              placeholder="Ej: V-12345678"
              className="w-full p-2 rounded-md border border-amber-300 dark:border-amber-600/50 bg-transparent focus:outline-amber-500 text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500"
            />
          </div>

          {/* Cambiado a grid-cols-1 por defecto, md:grid-cols-2 en pantallas medianas/grandes */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Nombre(s) <span className="text-base text-red-600 dark:text-red-400">*</span></label>
              <input
                type="text"
                name="first_name"
                required
                className="w-full p-2 rounded-md border border-zinc-300 bg-transparent focus:outline-blue-500 text-zinc-900 dark:text-zinc-100"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Apellido(s) <span className="text-base text-red-600 dark:text-red-400">*</span></label>
              <input
                type="text"
                name="last_name"
                required
                className="w-full p-2 rounded-md border border-zinc-300 bg-transparent focus:outline-blue-500 text-zinc-900 dark:text-zinc-100"
              />
            </div>
          </div>

          {/* Cambiado a grid-cols-1 por defecto */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Teléfono Fijo</label>
              <input
                type="tel"
                name="home_phone"
                className="w-full p-2 rounded-md border border-zinc-300 bg-transparent focus:outline-blue-500 text-zinc-900 dark:text-zinc-100"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Celular</label>
              <input
                type="tel"
                name="cell_phone"
                className="w-full p-2 rounded-md border border-zinc-300 bg-transparent focus:outline-blue-500 text-zinc-900 dark:text-zinc-100"
              />
            </div>
          </div>

          {/* Cambiado a grid-cols-1 por defecto */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Tipo de Persona <span className="text-base text-red-600 dark:text-red-400">*</span></label>
              <select
                name="person_type"
                required
                value={personType}
                onChange={(e) => handlePersonTypeChange(e.target.value)}
                className="w-full p-2 rounded-md border border-zinc-300 bg-zinc-50 text-zinc-900 dark:bg-zinc-700 dark:text-zinc-100 focus:outline-blue-500"
              >
                <option value="visitor">Visitante</option>
                <option value="member">Miembro</option>
                <option value="leader">Líder</option>
              </select>
            </div>

            {roleRequirementsValidationMessage && (
              <p className="text-sm text-red-600 dark:text-red-400 sm:col-span-2 font-medium">
                {roleRequirementsValidationMessage}
              </p>
            )}

            <div>
              <label className="block text-sm font-medium mb-1">Correo Electrónico</label>
              <input
                type="email"
                name="email"
                className="w-full p-2 rounded-md border border-zinc-300 bg-transparent focus:outline-blue-500 text-zinc-900 dark:text-zinc-100"
              />
            </div>

          </div>

          {/* Cambiado a grid-cols-1 por defecto */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Ciudad</label>
              <input
                type="text"
                name="city"
                className="w-full p-2 rounded-md border border-zinc-300 bg-transparent focus:outline-blue-500 text-zinc-900 dark:text-zinc-100"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1 text-zinc-700 dark:text-zinc-300">
                Fecha de Nacimiento
              </label>
              <DatePicker
                selected={selectedDate}
                onChange={(date: Date | null) => setSelectedDate(date)}
                dateFormat="dd/MMM/yyyy"
                placeholderText="Elige un día"
                locale="es"
                showMonthDropdown
                showYearDropdown
                dropdownMode="select"
                customInput={<input inputMode="none" />}
                maxDate={new Date()}
                dayClassName={(date) =>
                  date.getDay() === 0 || date.getDay() === 6 ? "weekend-day" : ""
                }
                className="w-full p-2 rounded-md border border-zinc-300 bg-transparent focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium text-zinc-900 dark:text-zinc-100 dark:border-zinc-600 text-center"
              />
              {ageLimitValidationMessage && (
                <p className="mt-1 text-sm text-red-600 dark:text-red-400 font-medium">
                  {ageLimitValidationMessage}
                </p>
              )}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Dirección Completa</label>
            <input
              type="text"
              name="address"
              className="w-full p-2 rounded-md border border-zinc-300 bg-transparent focus:outline-blue-500 text-zinc-900 dark:text-zinc-100"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Invitado por</label>
            <select
              name="invited_by_id"
              aria-label="Persona que realizó la invitación"
              defaultValue=""
              className="w-full p-2 rounded-md border border-zinc-300 bg-transparent focus:outline-blue-500 text-zinc-900 dark:text-zinc-100"
            >
              <option value="" className="text-zinc-900">Sin invitador</option>
              {initialPeople
                .filter((person) => person.id !== editingPerson?.id)
                .sort((first, second) =>
                  new Intl.Collator("es", { sensitivity: "base" }).compare(
                    `${first.first_name} ${first.last_name}`,
                    `${second.first_name} ${second.last_name}`,
                  )
                )
                .map((person) => (
                  <option key={person.id} value={person.id} className="text-zinc-900">
                    {person.first_name} {person.last_name}
                  </option>
                ))}
            </select>
          </div>

          {/* SECCIÓN: CHECKBOXES (En móvil van uno debajo del otro, en tablets/PC van en 2 columnas) */}
          <div className="bg-zinc-50 dark:bg-zinc-900/50 p-4 rounded-lg border border-zinc-200 dark:border-zinc-700/60 mt-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500 mb-3">Información y Necesidades Eclesiásticas</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                { name: "is_first_time_visitor", label: "Visitante por primera vez" },
                { name: "comes_from_another_church", label: "Viene de otra iglesia" },
                { name: "needs_prayer", label: "Necesita oración" },
                { name: "wants_to_be_visited", label: "Desea que lo visiten" },
                { name: "wants_bible_studies", label: "Desea estudios bíblicos" },
                { name: "is_new_in_area", label: "Nuevo en la zona" },
                { name: "accepted_jesus", label: "Aceptó a Jesús" },
                { name: "received_holy_spirit", label: "Recibió el Espíritu Santo" },
              ].map((item) => (
                <label key={item.name} className="flex items-start gap-2 text-sm text-zinc-700 dark:text-zinc-300 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    name={item.name}
                    checked={checkboxes[item.name]}
                    onChange={handleCheckboxChange}
                    disabled={item.name === "accepted_jesus" && personType === "member"}
                    className="mt-0.5 w-4 h-4 text-blue-600 rounded-sm border-zinc-300 focus:ring-blue-500 disabled:cursor-not-allowed"
                  />
                  <span>{item.label}</span>
                </label>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Observaciones / Notas</label>
            <textarea
              name="notes"
              rows={3}
              placeholder="Detalles o peticiones específicas..."
              className="w-full p-2 rounded-md border border-zinc-300 bg-transparent focus:outline-blue-500 text-zinc-900 dark:text-zinc-100 resize-none"
            />
          </div>

          {successMessage && (
            <p role="status" className="text-sm font-medium text-blue-600 dark:text-blue-400">
              {successMessage}
            </p>
          )}
          <div className="flex flex-col sm:flex-row gap-2 mt-2">
            <button
              type="submit"
              disabled={Boolean(roleValidationMessage) || isUpdating}
              className={`flex-1 text-white p-2 rounded-md font-semibold transition-colors ${roleValidationMessage || isUpdating ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'} ${editingPerson ? 'bg-amber-500 hover:bg-amber-600' : 'bg-blue-600 hover:bg-blue-700'}`}
            >
              {editingPerson ? "Actualizar" : "Guardar Persona"}
            </button>

            {editingPerson && (
              <button
                type="button"
                onClick={handleCancelEdit}
                disabled={isUpdating}
                className="bg-zinc-300 text-zinc-700 px-3 py-2 rounded-md font-semibold hover:bg-zinc-400 dark:bg-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-600 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
              >
                Cancelar
              </button>
            )}
          </div>
        </form>
      </section>


      {/* COLUMNA 2: LISTADO */}
      <section className="lg:col-span-5 bg-white p-6 rounded-xl shadow-xs border border-zinc-200 dark:bg-zinc-800 dark:border-zinc-700">
        <h2 className="text-md sm:text-xl font-bold mb-4 text-zinc-800 dark:text-zinc-200">
          Personas Registradas ({initialPeople.length})
        </h2>

        <PersonSearch value={searchTerm} onChange={setSearchTerm} />
        {isPersonSearchActive(searchTerm) && (
          <p className="text-xs font-medium text-blue-700 dark:text-blue-400 mb-2">
            Resultados: {filteredPeople.length}
          </p>
        )}
        <div className="flex flex-col gap-3 max-h-[700px] overflow-y-auto pr-2">
          {initialPeople.length === 0 ? (
            <p className="text-zinc-500 text-sm italic">No hay personas registradas aún.</p>
          ) : filteredPeople.length === 0 ? (
            <p className="text-zinc-500 italic text-sm text-center py-6 dark:text-zinc-400">
              No se encontraron personas que coincidan con la búsqueda
            </p>
          ) : (
            filteredPeople.map((person) => {
              // --- LÓGICA PARA CALCULAR LA EDAD ---
              let age: number | null = null;
              if (person.birth_date) {
                const birthDate = new Date(person.birth_date.replace(/-/g, '/'));
                const today = new Date();
                let calculatedAge = today.getFullYear() - birthDate.getFullYear();
                const monthDifference = today.getMonth() - birthDate.getMonth();

                if (monthDifference < 0 || (monthDifference === 0 && today.getDate() < birthDate.getDate())) {
                  calculatedAge--;
                }
                age = calculatedAge;
              }

              const currentRole = getRoleBadge(person.person_type);
              const inviter = person.invited_by_id
                ? initialPeople.find((candidate) => candidate.id === person.invited_by_id)
                : null;
              const inviterFirstName = inviter?.first_name.trim().split(/\s+/)[0] ?? "";
              const inviterLastName = inviter?.last_name.trim().split(/\s+/)[0] ?? "";

              return (
                <div
                  key={person.id}
                  className="p-3 bg-zinc-50 rounded-lg border border-zinc-100 dark:bg-zinc-700 dark:border-zinc-600 flex justify-between items-center gap-2"
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-sm truncate">
                      {person.first_name} {person.last_name}
                    </p>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                      Cédula: {person.id_number || "No registrada"}
                    </p>
                    {person.cell_phone && (
                      <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                        📱 Cel: {person.cell_phone}
                      </p>
                    )}
                    {person.notes?.trim() && (
                      <p className="text-xs text-amber-700 dark:text-amber-300 mt-1 whitespace-pre-wrap">
                        <span aria-hidden="true">📝 </span>
                        <strong>Notas:</strong> {person.notes}
                      </p>
                    )}

                    {/* CONTENEDOR DE ETIQUETAS */}
                    <div className="flex flex-wrap gap-1 mt-1.5">
                      <span className={`inline-block text-[10px] px-2 py-0.5 rounded-full ${currentRole.classes}`}>
                        {currentRole.label}
                      </span>
                      {/* ETIQUETA DE EDAD */}
                      {(person.last_name.includes("(B)") || person.last_name.includes("(b)") || (age !== null && age >= 0 && age <= 3)) && (
                        <span className="bg-sky-100 text-sky-800 dark:bg-sky-900/30 dark:text-sky-400 text-[10px] px-2 py-0.5 rounded-full font-medium flex items-center gap-0.5">
                          Bebé 👶
                        </span>
                      )}
                      {(person.last_name.includes("(N)") || person.last_name.includes("(n)") || (age !== null && age >= 4 && age <= 11)) && (
                        <span className="bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-400 text-[10px] px-2 py-0.5 rounded-full font-medium flex items-center gap-0.5">
                          Niño 👦
                        </span>
                      )}
                      {(person.last_name.includes("(A)") || person.last_name.includes("(a)") || (age !== null && age >= 12 && age <= 17)) && (
                        <span className="bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-400 text-[10px] px-2 py-0.5 rounded-full font-medium flex items-center gap-0.5">
                          Adolescente 👱
                        </span>
                      )}

                      {/* ETIQUETA: CRISTIANO (Aceptó a Jesús) */}
                      {person.accepted_jesus && (
                        <span className="bg-emerald-500 text-white dark:bg-emerald-600 text-[10px] px-2 py-0.5 rounded-full font-semibold flex items-center gap-0.5 shadow-xs">
                          Cristiano 🙏
                        </span>
                      )}

                      {person.is_first_time_visitor && (person.attendance_count ?? 0) < 2 && (
                        <span className="bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400 text-[10px] px-2 py-0.5 rounded-full font-medium">
                          1ra Vez
                        </span>
                      )}
                      {person.needs_prayer && (
                        <span className="bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400 text-[10px] px-2 py-0.5 rounded-full font-medium">
                          Oración 🙏
                        </span>
                      )}
                    </div>
                    <div className="mt-1.5 flex flex-col items-start gap-1">
                      <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-[11px] sm:text-[12px] font-medium px-2 py-1 rounded-md bg-blue-50 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                        📅 Asistencias: <strong className="font-bold">{person.attendance_count ?? 0}</strong>
                      </span>
                      {inviter && (
                        <button
                          type="button"
                          onClick={() => handleEditClick(inviter)}
                          disabled={isUpdating}
                          title={`Editar a ${inviterFirstName} ${inviterLastName}, quien realizó la invitación`}
                          aria-label={`Invitado por ${inviterFirstName} ${inviterLastName}`}
                          className="inline-flex min-w-0 shrink items-center gap-1 whitespace-nowrap rounded-full border border-violet-200 bg-violet-50 px-2 py-1 text-[10px] sm:text-[11px] font-semibold text-violet-700 shadow-xs transition-colors hover:border-violet-300 hover:bg-violet-100 focus:outline-none focus:ring-2 focus:ring-violet-500/40 disabled:cursor-not-allowed disabled:opacity-50 dark:border-violet-700/60 dark:bg-violet-900/30 dark:text-violet-300 dark:hover:bg-violet-900/50"
                        >
                          <UserRoundPlus aria-hidden="true" className="h-3 w-3" />
                          Invitado por {inviterFirstName} {inviterLastName}
                        </button>
                      )}
                    </div>
                  </div>

                  <button
                    onClick={() => handleEditClick(person)}
                    disabled={isUpdating}
                    className="text-xs bg-white text-zinc-700 border border-zinc-300 px-3 py-1.5 rounded-md hover:bg-zinc-100 dark:bg-zinc-600 dark:text-zinc-200 dark:border-zinc-500 dark:hover:bg-zinc-500 transition-colors cursor-pointer font-medium whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {editingPerson && editingPerson.id === person.id ? "Editando" : "Editar"}
                  </button>
                </div>
              );
            })
          )}
        </div>
      </section>

    </main>
  );
}