/**
 * LIFELINK — BLOOD COMPATIBILITY & CLINICAL EDUCATION MODULE
 * LifeLink blood compatibility and clinical education module
 * Detailed Red Blood Cell (RBC) compatibility logic, population prevalence,
 * and interactive compatibility matrix renderer.
 */

import { LIFELINK_CONFIG } from "./config.js";

const BLOOD_COMPATIBILITY_DATA = {
  "O-": {
    name: "O Negative",
    type: "O-",
    rhFactor: "Negative",
    antigens: "None",
    antibodies: "Anti-A, Anti-B",
    canDonateTo: ["O-", "O+", "A-", "A+", "B-", "B+", "AB-", "AB+"],
    canReceiveFrom: ["O-"],
    prevalenceIndia: "1.4%",
    badge: "Universal RBC Donor",
    description: "Contains neither A nor B antigens and no Rh factor, making it the emergency transfusion choice when recipient blood type is unknown."
  },
  "O+": {
    name: "O Positive",
    type: "O+",
    rhFactor: "Positive",
    antigens: "Rh factor only",
    antibodies: "Anti-A, Anti-B",
    canDonateTo: ["O+", "A+", "B+", "AB+"],
    canReceiveFrom: ["O+", "O-"],
    prevalenceIndia: "37.5%",
    badge: "Most Common Donor",
    description: "The most widely requested blood group across Indian hospitals; can help anyone with a positive Rh factor."
  },
  "A-": {
    name: "A Negative",
    type: "A-",
    rhFactor: "Negative",
    antigens: "A antigen only",
    antibodies: "Anti-B",
    canDonateTo: ["A-", "A+", "AB-", "AB+"],
    canReceiveFrom: ["A-", "O-"],
    prevalenceIndia: "0.6%",
    badge: "Rare Donor Group",
    description: "Contains A antigens without Rh factor. Can receive red blood cells strictly from A- and O- donors."
  },
  "A+": {
    name: "A Positive",
    type: "A+",
    rhFactor: "Positive",
    antigens: "A antigen, Rh factor",
    antibodies: "Anti-B",
    canDonateTo: ["A+", "AB+"],
    canReceiveFrom: ["A+", "A-", "O+", "O-"],
    prevalenceIndia: "21.4%",
    badge: "Common Blood Group",
    description: "Second most prevalent group in India. Crucial for standard scheduled hospital surgeries and cancer therapies."
  },
  "B-": {
    name: "B Negative",
    type: "B-",
    rhFactor: "Negative",
    antigens: "B antigen only",
    antibodies: "Anti-A",
    canDonateTo: ["B-", "B+", "AB-", "AB+"],
    canReceiveFrom: ["B-", "O-"],
    prevalenceIndia: "1.1%",
    badge: "Rare Donor Group",
    description: "Contains B antigens without Rh factor. High demand in regional thalassemia care centers."
  },
  "B+": {
    name: "B Positive",
    type: "B+",
    rhFactor: "Positive",
    antigens: "B antigen, Rh factor",
    antibodies: "Anti-A",
    canDonateTo: ["B+", "AB+"],
    canReceiveFrom: ["B+", "B-", "O+", "O-"],
    prevalenceIndia: "32.1%",
    badge: "Very High Demand",
    description: "One of the most widespread groups across South Asia. Widely utilized in cardiac and trauma care."
  },
  "AB-": {
    name: "AB Negative",
    type: "AB-",
    rhFactor: "Negative",
    antigens: "A and B antigens",
    antibodies: "None",
    canDonateTo: ["AB-", "AB+"],
    canReceiveFrom: ["AB-", "A-", "B-", "O-"],
    prevalenceIndia: "0.4%",
    badge: "Rarest Blood Type",
    description: "The rarest blood type in India; voluntary registrations of AB- donors are of paramount clinical importance."
  },
  "AB+": {
    name: "AB Positive",
    type: "AB+",
    rhFactor: "Positive",
    antigens: "A and B antigens, Rh factor",
    antibodies: "None",
    canDonateTo: ["AB+"],
    canReceiveFrom: ["AB+", "AB-", "A+", "A-", "B+", "B-", "O+", "O-"],
    prevalenceIndia: "5.5%",
    badge: "Universal RBC Recipient",
    description: "Can safely receive red blood cells from any blood group because their blood contains neither anti-A nor anti-B antibodies."
  }
};

class BloodCompatibilityEngine {
  constructor() {
    this.data = BLOOD_COMPATIBILITY_DATA;
    this.groups = LIFELINK_CONFIG.BLOOD_GROUPS;
  }

  canDonate(donorGroup, recipientGroup) {
    if (!this.data[donorGroup] || !this.data[recipientGroup]) return false;
    return this.data[donorGroup].canDonateTo.includes(recipientGroup);
  }

  getCompatibleDonors(recipientGroup) {
    if (!this.data[recipientGroup]) return [];
    return this.data[recipientGroup].canReceiveFrom;
  }

  getCompatibleRecipients(donorGroup) {
    if (!this.data[donorGroup]) return [];
    return this.data[donorGroup].canDonateTo;
  }

  getGroupInfo(group) {
    return this.data[group] || null;
  }

  /**
   * Renders the interactive Compatibility Matrix Table into a container
   */
  renderMatrixTable(tableContainerId, selectedGroup = null) {
    const container = document.getElementById(tableContainerId);
    if (!container) return;

    let html = `
      <table class="compat-table" role="grid" aria-label="Red Blood Cell Compatibility Matrix">
        <thead>
          <tr>
            <th scope="col" style="text-align: left; background: #64152F; color: #FFF;">Recipient (Row) &#8595; / Donor (Col) &#8594;</th>
            ${this.groups.map(g => `<th scope="col" class="${selectedGroup === g ? 'active-highlight' : ''}">${g}</th>`).join('')}
          </tr>
        </thead>
        <tbody>
    `;

    this.groups.forEach(recipient => {
      const isSelectedRecipient = selectedGroup === recipient;
      html += `<tr>
        <th scope="row" style="text-align: left; background: ${isSelectedRecipient ? '#F8EDEF' : '#FFF'}; font-weight: 700; color: #3D0B1D;">
          ${recipient}
        </th>
      `;

      this.groups.forEach(donor => {
        const match = this.canDonate(donor, recipient);
        const cellClass = match ? 'compat-match' : 'compat-no-match';
        const isSelectedCell = (selectedGroup === recipient || selectedGroup === donor);

        html += `
          <td class="${cellClass}" title="Donor ${donor} to Recipient ${recipient}: ${match ? 'Compatible' : 'Incompatible'}">
            ${match ? '<i class="fa-solid fa-check"></i>' : '<span style="opacity: 0.4;">&times;</span>'}
          </td>
        `;
      });

      html += `</tr>`;
    });

    html += `
        </tbody>
      </table>
    `;

    container.innerHTML = html;
  }
}

// Global Compatibility Singleton
window.BloodCompatibility = new BloodCompatibilityEngine();

export { BloodCompatibilityEngine };
