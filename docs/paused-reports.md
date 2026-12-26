# Desktop paused reports

The desktop accessibility description includes two more reports. The surface
tower is paused. The orbital panel only exposes the complete report while
End Scan is available. The next frame drops the old details on exit.

Run these checks on the combined build.

```sh
npm run build
node tests/lander-bus.mjs --fixtures
node tests/orbits.mjs --thorn
node scripts/serve.mjs
```

With the README browser environment run
`node tests/paused-report-browser.mjs` in another shell. Chrome 159
offline at 640 × 360 failed on the missing three-person bus reading on
5727f155a27e0874. With the same game and saves, 21ae36e5af7c59f0 passed
both crew sizes and both Thorn routes (748 and 848 seconds). Compare the
visible frame with the accessible canvas description before checking
removal. No physical screen reader or player study is implied.
