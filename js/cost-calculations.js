// Pure educational calculations. No tax rates, lender rates or offers are implied.
function amount(value, name, max = 1e12) {
  if (!Number.isFinite(value) || value < 0 || value > max) {
    throw new RangeError(`${name} không hợp lệ.`);
  }
  return value;
}

export function onRoadCost({
  price,
  registrationRate,
  plate,
  inspection,
  road,
  insurance,
  other,
}) {
  [price, plate, inspection, road, insurance, other].forEach((value) =>
    amount(value, 'Số tiền'),
  );
  amount(registrationRate, 'Tỷ lệ trước bạ', 100);
  const registration = (price * registrationRate) / 100;
  return {
    registration,
    total: price + registration + plate + inspection + road + insurance + other,
  };
}

export function loanSchedule({
  price,
  downPayment,
  annualRate,
  months,
  method = 'annuity',
}) {
  amount(price, 'Giá xe');
  amount(downPayment, 'Trả trước');
  amount(annualRate, 'Lãi suất', 100);
  if (downPayment > price)
    throw new RangeError('Trả trước không được vượt quá giá xe.');
  if (!Number.isInteger(months) || months < 1 || months > 120)
    throw new RangeError('Thời hạn phải là số nguyên từ 1 đến 120 tháng.');
  if (!['annuity', 'principal'].includes(method))
    throw new RangeError('Phương pháp tính không hợp lệ.');
  const principal = price - downPayment;
  const rate = annualRate / 1200;
  const payment = rate
    ? (principal * rate) / -Math.expm1(-months * Math.log1p(rate))
    : principal / months;
  const schedule = [];
  let balance = principal;
  for (let month = 1; month <= months; month++) {
    const opening = balance;
    const interest = opening * rate;
    const paidPrincipal =
      month === months
        ? opening
        : Math.min(
            opening,
            method === 'principal' ? principal / months : payment - interest,
          );
    balance = Math.max(0, opening - paidPrincipal);
    schedule.push({
      month,
      opening,
      principal: paidPrincipal,
      interest,
      payment: paidPrincipal + interest,
      balance,
    });
  }
  const totalInterest = schedule.reduce((sum, row) => sum + row.interest, 0);
  return {
    principal,
    totalInterest,
    total: principal + totalInterest,
    schedule,
  };
}

export function operatingCost({
  monthlyKm,
  years,
  kwhPer100,
  electricityPrice,
  litresPer100,
  petrolPrice,
  electricMaintenance,
  petrolMaintenance,
  homeShare = 100,
  swapPerKm = 0,
  rentPerMonth = 0,
}) {
  Object.values({
    monthlyKm,
    years,
    kwhPer100,
    electricityPrice,
    litresPer100,
    petrolPrice,
    electricMaintenance,
    petrolMaintenance,
    swapPerKm,
    rentPerMonth,
  }).forEach((value) => amount(value, 'Giả định'));
  const distance = monthlyKm * 12 * years;
  amount(homeShare, 'Tỷ lệ sạc tại nhà', 100);
  const homeDistance = (distance * homeShare) / 100;
  const electricEnergy =
    (homeDistance / 100) * kwhPer100 * electricityPrice +
    (distance - homeDistance) * swapPerKm;
  const petrolEnergy = (distance / 100) * litresPer100 * petrolPrice;
  const electricTotal =
    electricEnergy + electricMaintenance * years + rentPerMonth * 12 * years;
  const petrolTotal = petrolEnergy + petrolMaintenance * years;
  return {
    distance,
    electricEnergy,
    petrolEnergy,
    electricTotal,
    petrolTotal,
    difference: petrolTotal - electricTotal,
  };
}

export function plateEstimate(product, price, province, special) {
  if (!province) return 0;
  const urban = !special && ['Hà Nội', 'Hồ Chí Minh'].includes(province);
  if (product.group !== 'scooter') {
    if (['ecvan', 'ebus'].includes(product.id)) return urban ? 350000 : 100000;
    return urban ? 14000000 : 140000;
  }
  if (!urban) return 105000;
  if (price <= 15000000) return 700000;
  return price <= 40000000 ? 1400000 : 2800000;
}
