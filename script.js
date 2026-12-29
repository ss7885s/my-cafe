const reservationLink = document.querySelector(".menu-button");
const reservationHeading = document.querySelector("#reservation");

reservationLink.addEventListener("click", (event) => {
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  reservationHeading.focus({ preventScroll: true });
});

const menuPreview = document.querySelector(".menu-preview");
const previewPhoto = menuPreview.querySelector(".preview-photo");
const previewName = menuPreview.querySelector("#preview-name");
const previewPrice = menuPreview.querySelector("#preview-price");

document.querySelectorAll(".photo-zoom-button").forEach((button) => {
  button.addEventListener("click", () => {
    const card = button.closest(".menu-card");
    const photo = button.querySelector("img").cloneNode();
    photo.classList.remove("hero-image");
    photo.loading = "eager";

    previewName.textContent = card ? card.querySelector("h3").textContent : button.dataset.previewName;
    previewPrice.textContent = card ? card.querySelector(".menu-details p").textContent : "";
    previewPhoto.replaceChildren(photo);
    menuPreview.showModal();
  });
});

menuPreview.addEventListener("click", (event) => {
  if (event.target === menuPreview) menuPreview.close();
});

const reservationKey = "seaside-cafe-reservations-v1";
const reservationForm = document.querySelector("#reservation-form");
const { nickname, menu, quantity, pickupTime } = reservationForm.elements;
const saveReservation = reservationForm.querySelector(".reservation-save");
const cancelReservation = document.querySelector("#reservation-cancel");
const reservationStatus = document.querySelector("#reservation-status");
const reservationTotal = document.querySelector("#reservation-total");
const reservationEmpty = document.querySelector("#reservation-empty");
const reservationList = document.querySelector("#reservation-list");
const reservationRow = document.querySelector("#reservation-row");
let editingReservationId = null;

function readReservations() {
  const stored = localStorage.getItem(reservationKey);
  const reservations = stored === null ? [] : JSON.parse(stored);
  if (!Array.isArray(reservations)) throw new Error("Invalid reservation list");
  return reservations;
}

function showFieldError(field, message) {
  document.getElementById(field.getAttribute("aria-describedby")).textContent = message;
  if (message) field.setAttribute("aria-invalid", "true");
  else field.removeAttribute("aria-invalid");
}

function resetReservationForm() {
  reservationForm.reset();
  for (const field of [nickname, menu, quantity, pickupTime]) showFieldError(field, "");
  editingReservationId = null;
  cancelReservation.hidden = true;
}

function editReservation(reservation) {
  resetReservationForm();
  editingReservationId = reservation.id;
  nickname.value = reservation.nickname;
  menu.value = reservation.menu;
  quantity.value = reservation.quantity;
  pickupTime.value = reservation.pickupTime;
  cancelReservation.hidden = false;
  reservationStatus.textContent = "";
  nickname.focus();
}

function deleteReservation(reservation) {
  if (!window.confirm("정말 지울까요?")) return;

  try {
    const remaining = readReservations().filter((item) => item.id !== reservation.id);
    localStorage.setItem(reservationKey, JSON.stringify(remaining));
    if (editingReservationId === reservation.id) resetReservationForm();
    renderReservations(remaining);
    reservationStatus.textContent = "예약 메모를 지웠어요.";
    reservationTotal.focus();
  } catch {
    reservationStatus.textContent = "지우지 못했어요. 다시 눌러 주세요.";
  }
}

function renderReservations(reservations) {
  reservationTotal.textContent = "예약 " + reservations.length + "건";
  reservationEmpty.hidden = reservations.length > 0;
  const rows = document.createDocumentFragment();

  for (const reservation of reservations) {
    const row = reservationRow.content.cloneNode(true);
    row.querySelector(".reservation-item").textContent = reservation.menu + " " + reservation.quantity + "개";
    row.querySelector(".reservation-time").textContent = "찾을 시간 " + (reservation.pickupTime || "미정");
    row.querySelector(".reservation-edit").addEventListener("click", () => editReservation(reservation));
    row.querySelector(".reservation-delete").addEventListener("click", () => deleteReservation(reservation));
    rows.append(row);
  }

  reservationList.replaceChildren(rows);
}

function refreshReservations() {
  try {
    renderReservations(readReservations());
  } catch {
    reservationStatus.textContent = "저장한 예약 메모를 불러오지 못했어요.";
  }
}

reservationForm.addEventListener("submit", (event) => {
  event.preventDefault();
  if (saveReservation.disabled) return;
  reservationStatus.textContent = "";

  const name = nickname.value.trim();
  const count = quantity.valueAsNumber;
  const fieldErrors = [
    [nickname, !name ? "별명을 적어 주세요." : [...name].length > 20 ? "별명은 20자까지 적어 주세요." : ""],
    [menu, menu.value ? "" : "메뉴를 골라 주세요."],
    [quantity, quantity.validity.badInput ? "개수는 1부터 10까지의 정수로 적어 주세요."
      : !quantity.value ? "개수를 적어 주세요."
      : !Number.isInteger(count) || count < 1 || count > 10 ? "개수는 1부터 10까지의 정수로 적어 주세요." : ""],
    [pickupTime, pickupTime.validity.badInput ? "찾을 시간을 올바르게 입력해 주세요." : ""]
  ];
  for (const [field, message] of fieldErrors) showFieldError(field, message);

  const firstError = fieldErrors.find(([, message]) => message);
  if (firstError) {
    firstError[0].focus();
    return;
  }

  saveReservation.disabled = true;
  try {
    const saved = readReservations();
    const reservation = {
      id: editingReservationId ?? crypto.randomUUID(),
      nickname: name,
      menu: menu.value,
      quantity: count,
      pickupTime: pickupTime.value
    };
    const updated = [reservation, ...saved.filter((item) => item.id !== reservation.id)];
    localStorage.setItem(reservationKey, JSON.stringify(updated));
    resetReservationForm();
    renderReservations(updated);
    reservationStatus.textContent = "예약 메모를 저장했어요.";
  } catch {
    reservationStatus.textContent = "저장하지 못했어요. 다시 눌러 주세요";
  } finally {
    window.setTimeout(() => { saveReservation.disabled = false; }, 450);
  }
});

cancelReservation.addEventListener("click", () => {
  resetReservationForm();
  reservationStatus.textContent = "";
  nickname.focus();
});

window.addEventListener("storage", (event) => {
  if (event.key === reservationKey || event.key === null) refreshReservations();
});
refreshReservations();

const menuGrid = document.querySelector(".menu-grid");
const orderItems = document.querySelector(".menu-order-items");
const orderAmount = document.querySelector(".menu-order-amount");
const formatWon = new Intl.NumberFormat("ko-KR");
const menuOrderCards = [...menuGrid.querySelectorAll(".menu-card")].map((card) => ({
  name: card.querySelector("h3").textContent,
  price: Number(card.querySelector("data").value),
  quantity: card.querySelector(".menu-quantity"),
  subtotal: card.querySelector(".menu-subtotal strong")
}));

function updateMenuOrder() {
  let total = 0;
  const items = document.createDocumentFragment();

  for (const card of menuOrderCards) {
    const quantity = Number(card.quantity.value);
    const subtotal = card.price * quantity;
    card.subtotal.textContent = formatWon.format(subtotal) + "원";
    total += subtotal;
    if (quantity === 0) continue;

    const item = document.createElement("li");
    item.textContent = card.name + " " + quantity + "개 · " + formatWon.format(subtotal) + "원";
    items.append(item);
  }

  orderItems.hidden = !items.hasChildNodes();
  orderItems.replaceChildren(items);
  orderAmount.value = formatWon.format(total) + "원";
}

menuGrid.addEventListener("change", updateMenuOrder);
window.addEventListener("pageshow", updateMenuOrder);
updateMenuOrder();
