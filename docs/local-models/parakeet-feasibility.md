# Parakeet Feasibility Spike

Status: experimental.

## Decision

Use `sherpa-onnx` as the open local runtime path for Parakeet experiments. Do not add the paid Argmax SDK.

## What Is Feasible

- NVIDIA Parakeet can stay in the model catalog as an experimental local voice model.
- The runtime path should expect `sherpa-onnx` binaries plus ONNX artifacts:
  - `encoder.int8.onnx`
  - `decoder.int8.onnx`
  - `joiner.int8.onnx`
  - `tokens.txt`
- The recorder currently captures WebM/Opus in Electron. Parakeet should not be enabled until we add a conversion step to 16 kHz mono WAV/PCM.

## Blockers Before Activation

- Bundle or locate a macOS `sherpa-onnx` binary.
- Download and verify Parakeet ONNX artifacts.
- Add audio conversion from MediaRecorder output to WAV/PCM.
- Add a real runtime smoke test with a known audio fixture.

## Sources

- sherpa-onnx docs: https://k2-fsa.github.io/sherpa/onnx/
- sherpa-onnx repository: https://github.com/k2-fsa/sherpa-onnx
- NVIDIA Parakeet v2 model page: https://huggingface.co/nvidia/parakeet-tdt-0.6b-v2
