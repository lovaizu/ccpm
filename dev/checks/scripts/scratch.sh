scratch="$(mktemp -d)"
trap 'rm -r "$scratch"' EXIT
for signal_that_skips_the_exit_trap in INT TERM HUP; do
  trap "rm -r \"\$scratch\"; trap - EXIT $signal_that_skips_the_exit_trap;\
    kill -s $signal_that_skips_the_exit_trap \$\$" $signal_that_skips_the_exit_trap
done
