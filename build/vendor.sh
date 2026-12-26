#!/bin/bash
# Fetch the third-party sources that build/ converts (only needed to regenerate models). Run from the project root.
set -e; mkdir -p vendor; cd vendor; export GIT_LFS_SKIP_SMUDGE=1
git clone --depth 1 https://github.com/Jakey-Snakey-Studios/fleet fleet
git clone --depth 1 --filter=blob:none --no-checkout https://github.com/Jakey-Snakey-Studios/crumple-zone crumple-zone; (cd crumple-zone && git checkout HEAD -- assets/tex)
git clone --depth 1 --filter=blob:none --no-checkout https://github.com/microsoft/microsoft-rocketbox rocketbox; cd rocketbox
X=Assets/Animations/all_animations_max_motextr_; A=Assets/Avatars
git checkout HEAD -- Assets/Animals/Cow_Brown_01 Assets/Animals/Cow_Black_01 Assets/Animals/Dog_GermanShepard_01 $A/Adults/Male_Adult_03 $A/Adults/Male_Adult_08 $A/Adults/Female_Adult_05 $A/Adults/Female_Adult_09 $A/Children/Male_Child_01 $A/Children/Female_Child_01 $A/Professions/Construction_Male_01 $A/Professions/Business_Male_01 ${X}xy/m_walk_neutral_01.max.fbx ${X}xy/f_walk_neutral_01.max.fbx ${X}xy/m_run_fast_01.max.fbx ${X}xy/f_run_neutral_01.max.fbx ${X}static/m_idle_neutral_01.max.fbx ${X}static/m_sit_chair_idle_neutral_01.max.fbx
