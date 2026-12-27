cd /home/user/drive-safe; for i in close_follow blind_spot merge_both ramp_merge missed_exit; do timeout 280 node test/more.mjs $i ${1:-10} | grep -v 合格; done
