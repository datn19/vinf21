export function mountLoanChart(figure, schedule) {
  const canvas = figure.querySelector('canvas');
  const context = canvas.getContext('2d');
  if (!context) return () => {};

  const height = 208;
  const maxPayment = Math.max(1, ...schedule.map((row) => row.payment));
  const format = new Intl.NumberFormat('vi-VN', { notation: 'compact' });

  function draw() {
    const width = Math.floor(figure.clientWidth);
    if (!width) return;
    const scale = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = width * scale;
    canvas.height = height * scale;
    context.setTransform(scale, 0, 0, scale, 0, 0);
    context.font = `12px ${getComputedStyle(figure).fontFamily}`;
    context.textBaseline = 'middle';
    const left = 68;
    const top = 16;
    const bottom = height - 30;
    const barWidth = (width - left - 12) / schedule.length;
    const plotHeight = bottom - top;

    const dark = document.documentElement.dataset.theme === 'dark';
    const labelColor = dark ? '#9aa7bd' : '#536271';
    const gridColor = dark ? '#273349' : '#dce4ed';
    const interestColor = dark ? '#64748b' : '#516781';

    for (let tick = 0; tick <= 4; tick++) {
      const y = bottom - (plotHeight * tick) / 4;
      context.fillStyle = labelColor;
      context.fillText(format.format((maxPayment * tick) / 4), 0, y);
      context.fillStyle = gridColor;
      context.fillRect(left, y, width - left - 12, 1);
    }

    const blue =
      getComputedStyle(figure).getPropertyValue('--blue').trim() || '#1464f4';
    schedule.forEach((row, index) => {
      const x = left + index * barWidth;
      const principal = (row.principal / maxPayment) * plotHeight;
      const interest = (row.interest / maxPayment) * plotHeight;
      const width = barWidth > 3 ? barWidth - 1 : barWidth;
      context.fillStyle = blue;
      context.fillRect(x, bottom - principal, width, principal);
      context.fillStyle = interestColor;
      context.fillRect(x, bottom - principal - interest, width, interest);
    });
    context.fillStyle = labelColor;
    context.fillText(
      schedule.length === 1 ? 'Tháng 1' : `Tháng 1 → ${schedule.length}`,
      left,
      height - 11,
    );
  }

  draw();
  const observer = new ResizeObserver(draw);
  observer.observe(figure);
  window.addEventListener('themechange', draw);
  return () => {
    observer.disconnect();
    window.removeEventListener('themechange', draw);
  };
}
