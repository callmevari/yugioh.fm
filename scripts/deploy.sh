#!/usr/bin/env bash
# Builds the static site and publishes it: S3 bucket behind CloudFront.
# Needs the AWS CLI logged in (aws login). Usage: npm run deploy
set -euo pipefail
BUCKET="meld-fm-umdiw1"
DISTRIBUTION="ENW3ZSAJMET4F"

npm run export
# Hashed build files never change: cache them for a year.
aws s3 sync out/_next "s3://$BUCKET/_next" --delete --cache-control "public,max-age=31536000,immutable" --only-show-errors
# Card pictures: a day.
aws s3 sync out/cards "s3://$BUCKET/cards" --exclude "*.html" --exclude "*.txt" --cache-control "public,max-age=86400" --only-show-errors
# Pages and the rest: always revalidated, so a deploy shows up at once.
aws s3 sync out "s3://$BUCKET" --delete --exclude "_next/*" --exclude "cards/*.webp" --exclude "cards/*.jpg" --cache-control "public,max-age=0,must-revalidate" --only-show-errors
aws cloudfront create-invalidation --distribution-id "$DISTRIBUTION" --paths "/*" --query Invalidation.Id --output text
echo "Published: https://forbiddenmemories.net (CloudFront: https://d1gt7gohelpt5z.cloudfront.net)"
