export class LevelUpModal {
  constructor(containerEl, levelSubtitleEl) {
    this.containerEl = containerEl;
    this.levelSubtitleEl = levelSubtitleEl;
  }

  render(level, choices, onSelect) {
    if (this.levelSubtitleEl) {
      this.levelSubtitleEl.textContent = `LEVEL ${level} 달성! 강화 항목을 선택하세요.`;
    }
    this.containerEl.innerHTML = "";

    choices.forEach((choice) => {
      const card = document.createElement("button");
      card.type = "button";
      card.className = `choice-card ${choice.isNew ? "choice-new" : ""}`;
      card.innerHTML = `
        <div class="choice-top">
          <span class="choice-icon">${choice.icon}</span>
          <span class="choice-badge">${choice.badge}</span>
        </div>
        <h3>${choice.name}</h3>
        <p>${choice.description}</p>
      `;
      card.addEventListener("click", () => onSelect(choice));
      this.containerEl.appendChild(card);
    });
  }
}
