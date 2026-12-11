#!/bin/sh
# give every script a new version so phones never mix old and new code after an update
v=$(date +%s); sed -i -E "s#<script src=\"js/([a-z-]+)\.js(\?v=[0-9]+)?\"></script>#<script src=\"js/\1.js?v=$v\"></script>#g" index.html
