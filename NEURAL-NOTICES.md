# Local semantic model in Bedrock

The optional setting "Включить локальную модель" loads multilingual E5 Small, via local browser WebAssembly and 384-dimensional mean-pooled normalized embeddings. The quantized weights, tokenizer, and WASM are downloaded on demand (~145 MB total). No inference API is used. Notes and query text are not passed to the worker before model warmup is complete; after initialization, the worker disables its own fetch/XHR/WebSocket/EventSource/WebTransport access. Static runtime assets and model downloads are the only required network activity for this feature. Weights are cached by Transformers.js where browser Cache Storage is available; local vectors are stored by note ID and text fingerprint in IndexedDB. Disabling the feature clears vectors; model assets may remain cached for faster later re-enable. The Bedrock dictionary and lexical features remain available without this model. Up to 10,000 notes can be indexed; long notes use the title and sampled excerpts from the beginning, middle, and end. The lexical search separately analyzes the full body.

## Third-party materials and integrity

* **Transformers.js 2.17.2** by Hugging Face / Joshua Lochner, Apache-2.0. Exact vendored upstream minified browser build:
  <https://cdn.jsdelivr.net/npm/@xenova/transformers@2.17.2/dist/transformers.min.js>.
  SHA-256 `bcf7cf304e51f470ed59409622b9d6ffbad80dfcf5baf6a40c919e4b9c4ff812`; byte-for-byte identical to installed npm tarball's dist artifact. See `transformers-LICENSE.txt`. Source: <https://github.com/huggingface/transformers.js/tree/2.17.2>.
* The bundle contains **ONNX Runtime Web/Common 1.14.0**, Microsoft, MIT: <https://github.com/microsoft/onnxruntime/tree/v1.14.0>, with `onnxruntime-LICENSE.txt` and `onnxruntime-ThirdPartyNotices.txt`. **@huggingface/jinja 0.2.2**, MIT: <https://github.com/huggingface/huggingface.js/tree/main/packages/jinja>, see `jinja-LICENSE.txt`. The external runtime WASM files are requested on demand from the pinned Transformers.js release.
* **Multilingual E5-small**, Liang Wang et al., MIT model card: <https://huggingface.co/intfloat/multilingual-e5-small>. ONNX browser conversion at <https://huggingface.co/Xenova/multilingual-e5-small/tree/761b726dd34fb83930e26aab4e9ac3899aa1fa78>, pinned revision `761b726dd34fb83930e26aab4e9ac3899aa1fa78`. Weights are not redistributed in Bedrock. The original paper is <https://arxiv.org/abs/2402.05672>.

## Verification notes

* Existing dictionary regression tests pass. Synthetic 10,000-note benchmark tests lexical search, bounded links, approximate vector neighbor construction, cached vector search, and hidden-link filtering.
* Local real quantized ONNX model, pinned revision and normalized mean pooling, verified on synthetic text via official package 2.17.2 with remote models disabled. RU/EN earthquake paraphrases ~0.910 cosine versus unrelated chocolate cake ~0.741; RU/EN finance paraphrases ~0.914. The scratch-only Node runtime's optional image loader was stubbed (not the model or embedding code); this test does not establish browser hardware or mobile performance.
* First-run browser Worker model download and inference requires a platform supporting WebAssembly and worker modules; the setting gracefully falls back to dictionary matching if unavailable. Browser-specific availability/storage limits may vary.
