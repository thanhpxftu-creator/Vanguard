-- Đổi mã cùng một cổ phiếu phải giữ liên kết giá, nền cơ bản và sao kê.
alter table app.stock_daily drop constraint stock_daily_symbol_fkey,
  add constraint stock_daily_symbol_fkey foreign key (symbol) references app.stocks(symbol) on update cascade;
alter table app.stock_fundamentals drop constraint stock_fundamentals_symbol_fkey,
  add constraint stock_fundamentals_symbol_fkey foreign key (symbol) references app.stocks(symbol) on update cascade;
alter table app.period_positions drop constraint period_positions_symbol_fkey,
  add constraint period_positions_symbol_fkey foreign key (symbol) references app.stocks(symbol) on update cascade;
alter table app.period_trades drop constraint period_trades_symbol_fkey,
  add constraint period_trades_symbol_fkey foreign key (symbol) references app.stocks(symbol) on update cascade;
