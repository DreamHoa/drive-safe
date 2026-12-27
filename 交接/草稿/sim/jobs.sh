# jobs.sh out script args... in background
o=$1; shift; nohup node "$@" > $o 2>&1 &
