scratch="$(mktemp -d)"
trap 'rm -r "$scratch"' EXIT
for stop in INT TERM HUP; do
  trap "rm -r \"\$scratch\"; trap - EXIT $stop; kill -s $stop \$\$" $stop
done
