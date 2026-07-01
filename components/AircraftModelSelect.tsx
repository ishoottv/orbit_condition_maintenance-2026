"use client";

import { useMemo, useState } from "react";

const aircraftTypes = ["Single Engine", "Twin Engine", "Turboprop", "Jet", "Helicopter"];
const customManufacturer = "__custom_manufacturer__";
const customModel = "__custom_model__";

type AircraftModelLookup = {
  manufacturer: string;
  model: string;
  aircraftType: string;
};

export function AircraftModelSelect({
  models,
  defaultAircraftType,
  defaultManufacturer,
  defaultModel
}: {
  models: AircraftModelLookup[];
  defaultAircraftType?: string | null;
  defaultManufacturer?: string | null;
  defaultModel?: string | null;
}) {
  const inferredType = useMemo(
    () =>
      defaultAircraftType ||
      models.find((item) => item.manufacturer === defaultManufacturer && item.model === defaultModel)?.aircraftType ||
      "",
    [defaultAircraftType, defaultManufacturer, defaultModel, models]
  );
  const defaultManufacturerInList = models.some((item) => item.aircraftType === inferredType && item.manufacturer === defaultManufacturer);
  const defaultModelInList = models.some((item) => item.aircraftType === inferredType && item.manufacturer === defaultManufacturer && item.model === defaultModel);

  const [aircraftType, setAircraftType] = useState(inferredType);
  const [manufacturerSelection, setManufacturerSelection] = useState(defaultManufacturerInList ? defaultManufacturer || "" : defaultManufacturer ? customManufacturer : "");
  const [customManufacturerValue, setCustomManufacturerValue] = useState(defaultManufacturerInList ? "" : defaultManufacturer || "");
  const [manufacturerSearch, setManufacturerSearch] = useState("");
  const [modelSelection, setModelSelection] = useState(defaultModelInList ? defaultModel || "" : defaultModel ? customModel : "");
  const [customModelValue, setCustomModelValue] = useState(defaultModelInList ? "" : defaultModel || "");
  const [modelSearch, setModelSearch] = useState("");

  const manufacturers = useMemo(
    () =>
      Array.from(new Set(models.filter((item) => item.aircraftType === aircraftType).map((item) => item.manufacturer))).sort((a, b) => a.localeCompare(b)),
    [aircraftType, models]
  );
  const resolvedManufacturer = manufacturerSelection === customManufacturer ? customManufacturerValue.trim() : manufacturerSelection;
  const visibleManufacturers = useMemo(
    () => manufacturers.filter((manufacturer) => manufacturer.toLowerCase().includes(manufacturerSearch.trim().toLowerCase())),
    [manufacturerSearch, manufacturers]
  );
  const availableModels = useMemo(
    () =>
      Array.from(
        new Set(
          models
            .filter((item) => item.aircraftType === aircraftType && item.manufacturer === resolvedManufacturer)
            .map((item) => item.model)
        )
      ).sort((a, b) => a.localeCompare(b)),
    [aircraftType, models, resolvedManufacturer]
  );
  const visibleModels = useMemo(
    () => availableModels.filter((model) => model.toLowerCase().includes(modelSearch.trim().toLowerCase())),
    [availableModels, modelSearch]
  );
  const resolvedModel = modelSelection === customModel ? customModelValue.trim() : modelSelection;

  function changeAircraftType(value: string) {
    setAircraftType(value);
    setManufacturerSelection("");
    setCustomManufacturerValue("");
    setManufacturerSearch("");
    setModelSelection("");
    setCustomModelValue("");
    setModelSearch("");
  }

  function changeManufacturer(value: string) {
    setManufacturerSelection(value);
    setCustomManufacturerValue("");
    setManufacturerSearch("");
    setModelSelection(value === customManufacturer ? customModel : "");
    setCustomModelValue("");
    setModelSearch("");
  }

  return (
    <>
      <input type="hidden" name="aircraftType" value={aircraftType} />
      <input type="hidden" name="manufacturer" value={resolvedManufacturer} />
      <input type="hidden" name="make" value={resolvedManufacturer} />
      <input type="hidden" name="model" value={resolvedModel} />

      <div>
        <label className="label" htmlFor="aircraftTypeSelect">
          Aircraft type
        </label>
        <select id="aircraftTypeSelect" className="field mt-1" value={aircraftType} onChange={(event) => changeAircraftType(event.target.value)} required>
          <option value="">Select aircraft type</option>
          {aircraftTypes.map((type) => (
            <option key={type} value={type}>
              {type}
          </option>
        ))}
      </select>
      </div>

      <div>
        <label className="label" htmlFor="manufacturerSelect">
          Manufacturer
        </label>
        <input
          className="field mt-1"
          value={manufacturerSearch}
          onChange={(event) => setManufacturerSearch(event.target.value)}
          placeholder={aircraftType ? "Search manufacturers" : "Select type first"}
          disabled={!aircraftType || manufacturerSelection === customManufacturer}
        />
        <select
          id="manufacturerSelect"
          className="field mt-1"
          value={manufacturerSelection}
          onChange={(event) => changeManufacturer(event.target.value)}
          disabled={!aircraftType}
          required
        >
          <option value="">{aircraftType ? "Select manufacturer" : "Select type first"}</option>
          {visibleManufacturers.map((manufacturer) => (
            <option key={manufacturer} value={manufacturer}>
              {manufacturer}
            </option>
          ))}
          <option value={customManufacturer}>Manufacturer not listed</option>
        </select>
        {manufacturerSelection === customManufacturer ? (
          <input
            className="field mt-2"
            value={customManufacturerValue}
            onChange={(event) => setCustomManufacturerValue(event.target.value)}
            placeholder="Enter manufacturer"
            required
          />
        ) : null}
      </div>

      <div>
        <label className="label" htmlFor="modelSelect">
          Model
        </label>
        <input
          className="field mt-1"
          value={modelSearch}
          onChange={(event) => setModelSearch(event.target.value)}
          placeholder={resolvedManufacturer ? "Search models" : "Select manufacturer first"}
          disabled={!aircraftType || !resolvedManufacturer || modelSelection === customModel}
        />
        <select
          id="modelSelect"
          className="field mt-1"
          value={modelSelection}
          onChange={(event) => {
            setModelSelection(event.target.value);
            setCustomModelValue("");
            setModelSearch("");
          }}
          disabled={!aircraftType || !resolvedManufacturer}
          required
        >
          <option value="">{resolvedManufacturer ? "Select model" : "Select manufacturer first"}</option>
          {visibleModels.map((model) => (
            <option key={model} value={model}>
              {model}
            </option>
          ))}
          <option value={customModel}>Model not listed</option>
        </select>
        {modelSelection === customModel || manufacturerSelection === customManufacturer ? (
          <input
            className="field mt-2"
            value={customModelValue}
            onChange={(event) => setCustomModelValue(event.target.value)}
            placeholder="Enter model"
            required
          />
        ) : null}
      </div>
    </>
  );
}
