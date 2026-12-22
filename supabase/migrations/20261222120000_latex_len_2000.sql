alter table app.symbols
  drop constraint symbols_latex_len;

alter table app.symbols
  add constraint symbols_latex_len check (
    char_length(trim(both from latex)) >= 1
    and char_length(trim(both from latex)) <= 2000
  );
