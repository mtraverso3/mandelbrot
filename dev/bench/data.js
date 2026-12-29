window.BENCHMARK_DATA = {
  "lastUpdate": 1798561623778,
  "repoUrl": "https://github.com/mtraverso3/mandelbrot",
  "entries": {
    "Mandelbrot benchmarks": [
      {
        "commit": {
          "author": {
            "email": "marcostraverso2003@gmail.com",
            "name": "Marcos Traverso",
            "username": "mtraverso3"
          },
          "committer": {
            "email": "marcostraverso2003@gmail.com",
            "name": "Marcos Traverso",
            "username": "mtraverso3"
          },
          "distinct": true,
          "id": "ef70eee4af08e40767a8e5ffebeb441fd8a4b74c",
          "message": "Bump workflow actions and keep master bench runs from cancelling",
          "timestamp": "2026-09-25T10:43:47-05:00",
          "tree_id": "6ab6aa09d86fe587f6253f76437f2614ba294cb8",
          "url": "https://github.com/mtraverso3/mandelbrot/commit/ef70eee4af08e40767a8e5ffebeb441fd8a4b74c"
        },
        "date": 1790351185364,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "render/mandelbrot/normal",
            "value": 365.52,
            "range": "± 32.09",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 347.22 ms, max 437.97 ms, 5 samples"
          },
          {
            "name": "render/mandelbrot/flat",
            "value": 270.29,
            "range": "± 8.61",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 269.49 ms, max 291.92 ms, 5 samples"
          },
          {
            "name": "render/mini-mandelbrot/normal",
            "value": 772.22,
            "range": "± 7.64",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 756.47 ms, max 773.84 ms, 5 samples"
          },
          {
            "name": "render/mini-mandelbrot/flat",
            "value": 595.8,
            "range": "± 2.31",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 592.33 ms, max 597.55 ms, 5 samples"
          },
          {
            "name": "render/spirals/normal",
            "value": 729.43,
            "range": "± 11.52",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 707.73 ms, max 734.21 ms, 5 samples"
          },
          {
            "name": "render/quad-spiral/normal",
            "value": 583.98,
            "range": "± 7.78",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 580.28 ms, max 598.38 ms, 5 samples"
          },
          {
            "name": "render/mandelbrot/normal/1-thread",
            "value": 1094.2,
            "range": "± 0.84",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 1 threads; min 1093.71 ms, max 1096.06 ms, 5 samples"
          },
          {
            "name": "render/mandelbrot/normal/full-res",
            "value": 5860.39,
            "range": "± 153.45",
            "unit": "ms",
            "extra": "4096x3280, 1500 iterations, 4 threads; min 5548.49 ms, max 5886.11 ms, 3 samples"
          },
          {
            "name": "encode/png/full-res",
            "value": 45.98,
            "range": "± 0.39",
            "unit": "ms",
            "extra": "4096x3280, 5369 KiB; min 45.63 ms, max 46.65 ms, 5 samples"
          },
          {
            "name": "downsample/lanczos3/full-res",
            "value": 259.75,
            "range": "± 0.31",
            "unit": "ms",
            "extra": "4096x3280 -> 2048x1640; min 259.43 ms, max 260.26 ms, 5 samples"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "marcostraverso2003@gmail.com",
            "name": "Marcos Traverso",
            "username": "mtraverso3"
          },
          "committer": {
            "email": "marcostraverso2003@gmail.com",
            "name": "Marcos Traverso",
            "username": "mtraverso3"
          },
          "distinct": true,
          "id": "4013e486c92e2e4ade4b254d6319afc31c2c1f03",
          "message": "Use as_chunks_mut for fixed-size pixel chunks",
          "timestamp": "2026-09-25T11:21:14-05:00",
          "tree_id": "8a76a7aaeaee05b9dd82d7c7dc75b599249d219d",
          "url": "https://github.com/mtraverso3/mandelbrot/commit/4013e486c92e2e4ade4b254d6319afc31c2c1f03"
        },
        "date": 1790353386895,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "render/mandelbrot/normal",
            "value": 60.66,
            "range": "± 7.84",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 56.93 ms, max 78.19 ms, 5 samples"
          },
          {
            "name": "render/mandelbrot/flat",
            "value": 48.63,
            "range": "± 6.42",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 42.39 ms, max 57.71 ms, 5 samples"
          },
          {
            "name": "render/mini-mandelbrot/normal",
            "value": 789.57,
            "range": "± 31.52",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 786.63 ms, max 869.34 ms, 5 samples"
          },
          {
            "name": "render/mini-mandelbrot/flat",
            "value": 593.51,
            "range": "± 54.59",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 588.67 ms, max 729.45 ms, 5 samples"
          },
          {
            "name": "render/spirals/normal",
            "value": 731.97,
            "range": "± 14.32",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 730.91 ms, max 768.23 ms, 5 samples"
          },
          {
            "name": "render/quad-spiral/normal",
            "value": 509.46,
            "range": "± 1.09",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 508.02 ms, max 511.20 ms, 5 samples"
          },
          {
            "name": "render/mandelbrot/normal/1-thread",
            "value": 129.75,
            "range": "± 0.64",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 1 threads; min 129.71 ms, max 131.36 ms, 5 samples"
          },
          {
            "name": "render/mandelbrot/normal/full-res",
            "value": 741.59,
            "range": "± 21.9",
            "unit": "ms",
            "extra": "4096x3280, 1500 iterations, 4 threads; min 716.00 ms, max 769.62 ms, 3 samples"
          },
          {
            "name": "encode/png/full-res",
            "value": 56.24,
            "range": "± 0.43",
            "unit": "ms",
            "extra": "4096x3280, 5369 KiB; min 55.78 ms, max 56.87 ms, 5 samples"
          },
          {
            "name": "downsample/lanczos3/full-res",
            "value": 58.56,
            "range": "± 0.17",
            "unit": "ms",
            "extra": "4096x3280 -> 2048x1640; min 58.32 ms, max 58.81 ms, 5 samples"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "marcostraverso2003@gmail.com",
            "name": "Marcos Traverso",
            "username": "mtraverso3"
          },
          "committer": {
            "email": "marcostraverso2003@gmail.com",
            "name": "Marcos Traverso",
            "username": "mtraverso3"
          },
          "distinct": true,
          "id": "3a26fb8c258d3c8a9964b243222487726b3b4375",
          "message": "Benchmark base and head on the same runner",
          "timestamp": "2026-09-25T11:32:01-05:00",
          "tree_id": "8a77f8070a6da64ef2b61ffbde84b3c64157f1a4",
          "url": "https://github.com/mtraverso3/mandelbrot/commit/3a26fb8c258d3c8a9964b243222487726b3b4375"
        },
        "date": 1790354052934,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "render/mandelbrot/normal",
            "value": 58.64,
            "range": "± 2.16",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 55.93 ms, max 64.01 ms, 17 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mandelbrot/flat",
            "value": 43.86,
            "range": "± 7.01",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 43.28 ms, max 59.87 ms, 21 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mini-mandelbrot/normal",
            "value": 767.46,
            "range": "± 1.91",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 766.49 ms, max 771.92 ms, 5 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mini-mandelbrot/flat",
            "value": 615.45,
            "range": "± 1.07",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 615.09 ms, max 617.96 ms, 5 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/spirals/normal",
            "value": 715.35,
            "range": "± 8.12",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 713.65 ms, max 735.32 ms, 5 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/quad-spiral/normal",
            "value": 487.41,
            "range": "± 0.45",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 487.12 ms, max 488.41 ms, 5 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mandelbrot/normal/1-thread",
            "value": 129.16,
            "range": "± 3.25",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 1 threads; min 128.96 ms, max 138.99 ms, 8 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mandelbrot/normal/full-res",
            "value": 705.64,
            "range": "± 0.86",
            "unit": "ms",
            "extra": "4096x3280, 1500 iterations, 4 threads; min 704.06 ms, max 706.06 ms, 3 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "encode/png/full-res",
            "value": 55.23,
            "range": "± 0.49",
            "unit": "ms",
            "extra": "4096x3280, 5369 KiB; min 55.08 ms, max 57.13 ms, 19 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "downsample/lanczos3/full-res",
            "value": 56.21,
            "range": "± 0.58",
            "unit": "ms",
            "extra": "4096x3280 -> 2048x1640; min 55.84 ms, max 57.97 ms, 18 samples; AMD EPYC 7763 64-Core Processor"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "marcostraverso2003@gmail.com",
            "name": "Marcos Traverso",
            "username": "mtraverso3"
          },
          "committer": {
            "email": "marcostraverso2003@gmail.com",
            "name": "Marcos Traverso",
            "username": "mtraverso3"
          },
          "distinct": true,
          "id": "304ffdda9b06b4942f762e346cd200eb4a258dbc",
          "message": "Add web CI, deploy and PR preview workflows",
          "timestamp": "2026-09-25T12:12:09-05:00",
          "tree_id": "b7c54633fc73d79ba5565aaf1436015d867f27a5",
          "url": "https://github.com/mtraverso3/mandelbrot/commit/304ffdda9b06b4942f762e346cd200eb4a258dbc"
        },
        "date": 1790356455785,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "render/mandelbrot/normal",
            "value": 58.95,
            "range": "± 4.1",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 56.58 ms, max 74.01 ms, 17 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mandelbrot/flat",
            "value": 44.78,
            "range": "± 6.44",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 41.83 ms, max 58.66 ms, 21 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mini-mandelbrot/normal",
            "value": 770.07,
            "range": "± 2.5",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 766.33 ms, max 773.75 ms, 5 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mini-mandelbrot/flat",
            "value": 587.36,
            "range": "± 1.43",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 585.65 ms, max 589.65 ms, 5 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/spirals/normal",
            "value": 731.06,
            "range": "± 14.37",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 714.27 ms, max 752.69 ms, 5 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/quad-spiral/normal",
            "value": 486.34,
            "range": "± 7.32",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 485.54 ms, max 501.75 ms, 5 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mandelbrot/normal/1-thread",
            "value": 128.49,
            "range": "± 0.36",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 1 threads; min 128.45 ms, max 129.40 ms, 8 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mandelbrot/normal/full-res",
            "value": 704.56,
            "range": "± 3.74",
            "unit": "ms",
            "extra": "4096x3280, 1500 iterations, 4 threads; min 704.03 ms, max 712.21 ms, 3 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "encode/png/full-res",
            "value": 55.87,
            "range": "± 0.34",
            "unit": "ms",
            "extra": "4096x3280, 5369 KiB; min 55.71 ms, max 57.31 ms, 18 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "downsample/lanczos3/full-res",
            "value": 58.96,
            "range": "± 0.52",
            "unit": "ms",
            "extra": "4096x3280 -> 2048x1640; min 58.50 ms, max 60.41 ms, 17 samples; AMD EPYC 7763 64-Core Processor"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "marcostraverso2003@gmail.com",
            "name": "Marcos Traverso",
            "username": "mtraverso3"
          },
          "committer": {
            "email": "noreply@github.com",
            "name": "GitHub",
            "username": "web-flow"
          },
          "distinct": true,
          "id": "47d05e4247bb58e64662ed717b1fc3c55d5d74e4",
          "message": "Add interactive web explorer link to README\n\nAdded link to interactive web explorer for Mandelbrot CLI.",
          "timestamp": "2026-09-25T12:24:34-05:00",
          "tree_id": "847c6d7b4258429bd3b167cc29a46041cc90cc49",
          "url": "https://github.com/mtraverso3/mandelbrot/commit/47d05e4247bb58e64662ed717b1fc3c55d5d74e4"
        },
        "date": 1790357157282,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "render/mandelbrot/normal",
            "value": 58.49,
            "range": "± 6.83",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 55.91 ms, max 79.21 ms, 17 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mandelbrot/flat",
            "value": 42.24,
            "range": "± 2.93",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 41.72 ms, max 54.52 ms, 24 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mini-mandelbrot/normal",
            "value": 779.46,
            "range": "± 10.99",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 765.70 ms, max 791.20 ms, 5 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mini-mandelbrot/flat",
            "value": 586.5,
            "range": "± 12.04",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 585.43 ms, max 617.04 ms, 5 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/spirals/normal",
            "value": 717.08,
            "range": "± 4.97",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 715.14 ms, max 728.45 ms, 5 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/quad-spiral/normal",
            "value": 487.72,
            "range": "± 5.29",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 485.94 ms, max 500.38 ms, 5 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mandelbrot/normal/1-thread",
            "value": 128.5,
            "range": "± 0.46",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 1 threads; min 128.27 ms, max 129.62 ms, 8 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mandelbrot/normal/full-res",
            "value": 704.4,
            "range": "± 3.03",
            "unit": "ms",
            "extra": "4096x3280, 1500 iterations, 4 threads; min 703.24 ms, max 710.17 ms, 3 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "encode/png/full-res",
            "value": 55.34,
            "range": "± 0.36",
            "unit": "ms",
            "extra": "4096x3280, 5369 KiB; min 55.20 ms, max 56.60 ms, 19 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "downsample/lanczos3/full-res",
            "value": 56.49,
            "range": "± 0.22",
            "unit": "ms",
            "extra": "4096x3280 -> 2048x1640; min 56.14 ms, max 57.27 ms, 18 samples; AMD EPYC 7763 64-Core Processor"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "marcostraverso2003@gmail.com",
            "name": "Marcos Traverso",
            "username": "mtraverso3"
          },
          "committer": {
            "email": "marcostraverso2003@gmail.com",
            "name": "Marcos Traverso",
            "username": "mtraverso3"
          },
          "distinct": true,
          "id": "0fe4de00b0d240a5047a6f49443a23cd9204a324",
          "message": "Support deep zoom in the CLI and web viewer",
          "timestamp": "2026-09-25T13:32:19-05:00",
          "tree_id": "8ca012407fda00ce7aaff5f481045cac61fa81ec",
          "url": "https://github.com/mtraverso3/mandelbrot/commit/0fe4de00b0d240a5047a6f49443a23cd9204a324"
        },
        "date": 1790361321433,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "render/mandelbrot/normal",
            "value": 60.5,
            "range": "± 7.52",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 58.49 ms, max 88.17 ms, 16 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mandelbrot/flat",
            "value": 42.67,
            "range": "± 0.62",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 42.52 ms, max 44.86 ms, 24 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mini-mandelbrot/normal",
            "value": 820.97,
            "range": "± 1.57",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 820.12 ms, max 824.31 ms, 5 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mini-mandelbrot/flat",
            "value": 601.34,
            "range": "± 14.83",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 600.76 ms, max 638.32 ms, 5 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/spirals/normal",
            "value": 767.87,
            "range": "± 2.43",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 763.78 ms, max 770.83 ms, 5 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/quad-spiral/normal",
            "value": 530.83,
            "range": "± 5.88",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 519.62 ms, max 532.86 ms, 5 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mandelbrot/normal/1-thread",
            "value": 130.72,
            "range": "± 0.24",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 1 threads; min 130.53 ms, max 131.24 ms, 8 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mandelbrot/normal/full-res",
            "value": 736.84,
            "range": "± 0.68",
            "unit": "ms",
            "extra": "4096x3280, 1500 iterations, 4 threads; min 735.53 ms, max 737.06 ms, 3 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/deep-seahorse/normal",
            "value": 5497.91,
            "range": "± 62.90",
            "unit": "ms",
            "extra": "320x256, 30000 iterations, 4 threads; min 5366.41 ms, max 5501.68 ms, 3 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/misiurewicz-1e100/normal",
            "value": 602.81,
            "range": "± 2.01",
            "unit": "ms",
            "extra": "1024x820, 3000 iterations, 4 threads; min 601.07 ms, max 606.06 ms, 5 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "encode/png/full-res",
            "value": 54.59,
            "range": "± 0.43",
            "unit": "ms",
            "extra": "4096x3280, 5369 KiB; min 54.36 ms, max 56.20 ms, 19 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "downsample/lanczos3/full-res",
            "value": 58.64,
            "range": "± 0.35",
            "unit": "ms",
            "extra": "4096x3280 -> 2048x1640; min 58.06 ms, max 59.55 ms, 18 samples; AMD EPYC 7763 64-Core Processor"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "marcostraverso2003@gmail.com",
            "name": "Marcos Traverso",
            "username": "mtraverso3"
          },
          "committer": {
            "email": "marcostraverso2003@gmail.com",
            "name": "Marcos Traverso",
            "username": "mtraverso3"
          },
          "distinct": true,
          "id": "4f128d71c765467da5e02c5dc8f9628bc46856b9",
          "message": "Fit color bands to the view at deep zoom",
          "timestamp": "2026-09-25T13:50:55-05:00",
          "tree_id": "be1ceec13140f260cf4fd8429fc1c33f4b726ed8",
          "url": "https://github.com/mtraverso3/mandelbrot/commit/4f128d71c765467da5e02c5dc8f9628bc46856b9"
        },
        "date": 1790362423523,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "render/mandelbrot/normal",
            "value": 48.03,
            "range": "± 4.64",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 46.09 ms, max 61.03 ms, 21 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/mandelbrot/flat",
            "value": 34.84,
            "range": "± 0.64",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 34.15 ms, max 35.74 ms, 29 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/mini-mandelbrot/normal",
            "value": 652.01,
            "range": "± 22.91",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 633.57 ms, max 699.53 ms, 5 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/mini-mandelbrot/flat",
            "value": 478.89,
            "range": "± 1.24",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 476.55 ms, max 479.67 ms, 5 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/spirals/normal",
            "value": 590.6,
            "range": "± 2.04",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 589.88 ms, max 595.26 ms, 5 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/quad-spiral/normal",
            "value": 409.92,
            "range": "± 5.41",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 403.22 ms, max 416.10 ms, 5 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/mandelbrot/normal/1-thread",
            "value": 104.16,
            "range": "± 0.91",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 1 threads; min 103.97 ms, max 106.99 ms, 10 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/mandelbrot/normal/full-res",
            "value": 584.88,
            "range": "± 2.66",
            "unit": "ms",
            "extra": "4096x3280, 1500 iterations, 4 threads; min 579.84 ms, max 585.95 ms, 3 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/deep-seahorse/normal",
            "value": 4787.63,
            "range": "± 3.34",
            "unit": "ms",
            "extra": "320x256, 30000 iterations, 4 threads; min 4786.70 ms, max 4794.21 ms, 3 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/misiurewicz-1e100/normal",
            "value": 510.79,
            "range": "± 0.87",
            "unit": "ms",
            "extra": "1024x820, 3000 iterations, 4 threads; min 510.11 ms, max 512.63 ms, 5 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "encode/png/full-res",
            "value": 45.41,
            "range": "± 0.19",
            "unit": "ms",
            "extra": "4096x3280, 5369 KiB; min 45.29 ms, max 46.24 ms, 22 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "downsample/lanczos3/full-res",
            "value": 48.18,
            "range": "± 0.36",
            "unit": "ms",
            "extra": "4096x3280 -> 2048x1640; min 47.86 ms, max 49.67 ms, 21 samples; AMD EPYC 9V74 80-Core Processor"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "marcostraverso2003@gmail.com",
            "name": "Marcos Traverso",
            "username": "mtraverso3"
          },
          "committer": {
            "email": "marcostraverso2003@gmail.com",
            "name": "Marcos Traverso",
            "username": "mtraverso3"
          },
          "distinct": true,
          "id": "a790303a3911278cb52f1101c778ae528e95f10f",
          "message": "Trim comments to the non-obvious",
          "timestamp": "2026-09-25T14:13:54-05:00",
          "tree_id": "66bc55809de6e72c59bf4d2fdc9362798f6931e8",
          "url": "https://github.com/mtraverso3/mandelbrot/commit/a790303a3911278cb52f1101c778ae528e95f10f"
        },
        "date": 1790363778663,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "render/mandelbrot/normal",
            "value": 59.89,
            "range": "± 7.77",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 58.22 ms, max 81.82 ms, 16 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mandelbrot/flat",
            "value": 44.52,
            "range": "± 0.97",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 42.70 ms, max 45.34 ms, 23 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mini-mandelbrot/normal",
            "value": 789.47,
            "range": "± 48.09",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 786.94 ms, max 910.57 ms, 5 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mini-mandelbrot/flat",
            "value": 588.01,
            "range": "± 2.24",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 586.74 ms, max 591.82 ms, 5 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/spirals/normal",
            "value": 732.18,
            "range": "± 7.25",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 731.48 ms, max 750.01 ms, 5 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/quad-spiral/normal",
            "value": 506.78,
            "range": "± 4.07",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 498.55 ms, max 510.65 ms, 5 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mandelbrot/normal/1-thread",
            "value": 131.05,
            "range": "± 0.44",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 1 threads; min 130.97 ms, max 132.34 ms, 8 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mandelbrot/normal/full-res",
            "value": 726.45,
            "range": "± 5.06",
            "unit": "ms",
            "extra": "4096x3280, 1500 iterations, 4 threads; min 719.41 ms, max 731.77 ms, 3 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/deep-seahorse/normal",
            "value": 746.66,
            "range": "± 3.67",
            "unit": "ms",
            "extra": "320x256, 30000 iterations, 4 threads; min 741.94 ms, max 750.92 ms, 3 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/misiurewicz-1e100/normal",
            "value": 152.85,
            "range": "± 3.4",
            "unit": "ms",
            "extra": "1024x820, 3000 iterations, 4 threads; min 150.07 ms, max 159.29 ms, 7 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "encode/png/full-res",
            "value": 54.81,
            "range": "± 0.28",
            "unit": "ms",
            "extra": "4096x3280, 5369 KiB; min 54.65 ms, max 55.81 ms, 19 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "downsample/lanczos3/full-res",
            "value": 58.83,
            "range": "± 0.49",
            "unit": "ms",
            "extra": "4096x3280 -> 2048x1640; min 58.52 ms, max 60.75 ms, 17 samples; AMD EPYC 7763 64-Core Processor"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "marcostraverso2003@gmail.com",
            "name": "Marcos Traverso",
            "username": "mtraverso3"
          },
          "committer": {
            "email": "marcostraverso2003@gmail.com",
            "name": "Marcos Traverso",
            "username": "mtraverso3"
          },
          "distinct": true,
          "id": "14b8336b9529e3be0ebfc59a9362ebeb372d2af6",
          "message": "Choose iteration limits automatically",
          "timestamp": "2026-09-25T14:38:16-05:00",
          "tree_id": "e94022f11c586453388aac76227105685757f775",
          "url": "https://github.com/mtraverso3/mandelbrot/commit/14b8336b9529e3be0ebfc59a9362ebeb372d2af6"
        },
        "date": 1790365233833,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "render/mandelbrot/normal",
            "value": 60.3,
            "range": "± 7.03",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 57.46 ms, max 81.44 ms, 16 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mandelbrot/flat",
            "value": 43.12,
            "range": "± 0.97",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 42.85 ms, max 45.69 ms, 23 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mini-mandelbrot/normal",
            "value": 794.34,
            "range": "± 22.15",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 791.90 ms, max 849.57 ms, 5 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mini-mandelbrot/flat",
            "value": 600.01,
            "range": "± 1.58",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 598.07 ms, max 601.75 ms, 5 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/spirals/normal",
            "value": 739.32,
            "range": "± 1.44",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 737.98 ms, max 741.95 ms, 5 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/quad-spiral/normal",
            "value": 503.65,
            "range": "± 5.64",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 502.29 ms, max 517.45 ms, 5 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mandelbrot/normal/1-thread",
            "value": 128.63,
            "range": "± 0.08",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 1 threads; min 128.52 ms, max 128.75 ms, 8 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mandelbrot/normal/full-res",
            "value": 722.29,
            "range": "± 1.11",
            "unit": "ms",
            "extra": "4096x3280, 1500 iterations, 4 threads; min 721.14 ms, max 723.84 ms, 3 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/deep-seahorse/normal",
            "value": 699.51,
            "range": "± 7.29",
            "unit": "ms",
            "extra": "320x256, 30000 iterations, 4 threads; min 699.01 ms, max 714.72 ms, 3 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/misiurewicz-1e100/normal",
            "value": 150.78,
            "range": "± 1.09",
            "unit": "ms",
            "extra": "1024x820, 3000 iterations, 4 threads; min 148.60 ms, max 151.54 ms, 7 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "encode/png/full-res",
            "value": 55.58,
            "range": "± 0.36",
            "unit": "ms",
            "extra": "4096x3280, 5369 KiB; min 55.43 ms, max 56.68 ms, 18 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "downsample/lanczos3/full-res",
            "value": 58.83,
            "range": "± 0.48",
            "unit": "ms",
            "extra": "4096x3280 -> 2048x1640; min 58.43 ms, max 60.60 ms, 17 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "auto-iterations/mini-mandelbrot",
            "value": 34.53,
            "range": "± 2.92",
            "unit": "ms",
            "extra": "1024x820 view, chose 96000 iterations; min 33.67 ms, max 47.59 ms, 29 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "auto-iterations/deep-seahorse",
            "value": 114.8,
            "range": "± 0.93",
            "unit": "ms",
            "extra": "1024x820 view, chose 384000 iterations; min 113.64 ms, max 116.34 ms, 9 samples; AMD EPYC 7763 64-Core Processor"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "marcostraverso2003@gmail.com",
            "name": "Marcos Traverso",
            "username": "mtraverso3"
          },
          "committer": {
            "email": "marcostraverso2003@gmail.com",
            "name": "Marcos Traverso",
            "username": "mtraverso3"
          },
          "distinct": true,
          "id": "0765c59f8e1e6e19d4e8e11ef65ea4c67b9c87dd",
          "message": "Fix CI workflow syntax",
          "timestamp": "2026-09-25T15:25:33-05:00",
          "tree_id": "3aed9572295d1eddcdb1c8342c53998126036673",
          "url": "https://github.com/mtraverso3/mandelbrot/commit/0765c59f8e1e6e19d4e8e11ef65ea4c67b9c87dd"
        },
        "date": 1790368072603,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "render/mandelbrot/normal",
            "value": 58.52,
            "range": "± 8.1",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 57.36 ms, max 81.57 ms, 16 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mandelbrot/flat",
            "value": 42.72,
            "range": "± 0.78",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 42.59 ms, max 44.89 ms, 24 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mini-mandelbrot/normal",
            "value": 792.71,
            "range": "± 45.27",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 792.24 ms, max 905.79 ms, 5 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mini-mandelbrot/flat",
            "value": 595.01,
            "range": "± 1.49",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 594.37 ms, max 598.44 ms, 5 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/spirals/normal",
            "value": 741.22,
            "range": "± 1.61",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 738.94 ms, max 743.34 ms, 5 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/quad-spiral/normal",
            "value": 503.44,
            "range": "± 6.46",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 502.12 ms, max 516.33 ms, 5 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mandelbrot/normal/1-thread",
            "value": 128.57,
            "range": "± 0.11",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 1 threads; min 128.49 ms, max 128.80 ms, 8 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mandelbrot/normal/full-res",
            "value": 723.49,
            "range": "± 2.75",
            "unit": "ms",
            "extra": "4096x3280, 1500 iterations, 4 threads; min 723.03 ms, max 729.07 ms, 3 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/deep-seahorse/normal",
            "value": 713.25,
            "range": "± 4.8",
            "unit": "ms",
            "extra": "320x256, 30000 iterations, 4 threads; min 703.12 ms, max 713.37 ms, 3 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/misiurewicz-1e100/normal",
            "value": 150.97,
            "range": "± 0.84",
            "unit": "ms",
            "extra": "1024x820, 3000 iterations, 4 threads; min 150.06 ms, max 153.02 ms, 7 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "encode/png/full-res",
            "value": 55.35,
            "range": "± 0.54",
            "unit": "ms",
            "extra": "4096x3280, 5369 KiB; min 55.16 ms, max 57.29 ms, 19 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "downsample/lanczos3/full-res",
            "value": 56.84,
            "range": "± 0.29",
            "unit": "ms",
            "extra": "4096x3280 -> 2048x1640; min 56.52 ms, max 57.59 ms, 18 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "auto-iterations/mini-mandelbrot",
            "value": 34.08,
            "range": "± 0.56",
            "unit": "ms",
            "extra": "1024x820 view, chose 96000 iterations; min 33.60 ms, max 35.78 ms, 30 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "auto-iterations/deep-seahorse",
            "value": 113.05,
            "range": "± 0.87",
            "unit": "ms",
            "extra": "1024x820 view, chose 384000 iterations; min 112.40 ms, max 115.56 ms, 9 samples; AMD EPYC 7763 64-Core Processor"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "marcostraverso2003@gmail.com",
            "name": "Marcos Traverso",
            "username": "mtraverso3"
          },
          "committer": {
            "email": "marcostraverso2003@gmail.com",
            "name": "Marcos Traverso",
            "username": "mtraverso3"
          },
          "distinct": true,
          "id": "ae4d71632c7a326efddc3e6a2f6975ad88b8ea36",
          "message": "Add GPU benchmark scenarios",
          "timestamp": "2026-09-25T16:15:05-05:00",
          "tree_id": "27eb64669b8e81e781a863afc9257c98774c8bb6",
          "url": "https://github.com/mtraverso3/mandelbrot/commit/ae4d71632c7a326efddc3e6a2f6975ad88b8ea36"
        },
        "date": 1790371051330,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "render/mandelbrot/normal",
            "value": 41.7,
            "range": "± 4.11",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 38.34 ms, max 54.75 ms, 24 samples; Intel(R) Xeon(R) 6973P-C"
          },
          {
            "name": "render/mandelbrot/flat",
            "value": 28.43,
            "range": "± 2.41",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 27.62 ms, max 36.44 ms, 34 samples; Intel(R) Xeon(R) 6973P-C"
          },
          {
            "name": "render/mini-mandelbrot/normal",
            "value": 510.59,
            "range": "± 0.97",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 510.11 ms, max 512.50 ms, 5 samples; Intel(R) Xeon(R) 6973P-C"
          },
          {
            "name": "render/mini-mandelbrot/flat",
            "value": 391.13,
            "range": "± 12.86",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 382.38 ms, max 418.34 ms, 5 samples; Intel(R) Xeon(R) 6973P-C"
          },
          {
            "name": "render/spirals/normal",
            "value": 478.45,
            "range": "± 21.35",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 472.44 ms, max 529.78 ms, 5 samples; Intel(R) Xeon(R) 6973P-C"
          },
          {
            "name": "render/quad-spiral/normal",
            "value": 328.92,
            "range": "± 4.72",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 324.65 ms, max 336.22 ms, 5 samples; Intel(R) Xeon(R) 6973P-C"
          },
          {
            "name": "render/mandelbrot/normal/1-thread",
            "value": 94.69,
            "range": "± 5.96",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 1 threads; min 91.13 ms, max 110.66 ms, 11 samples; Intel(R) Xeon(R) 6973P-C"
          },
          {
            "name": "render/mandelbrot/normal/full-res",
            "value": 495.47,
            "range": "± 15.99",
            "unit": "ms",
            "extra": "4096x3280, 1500 iterations, 4 threads; min 481.26 ms, max 519.97 ms, 3 samples; Intel(R) Xeon(R) 6973P-C"
          },
          {
            "name": "render/deep-seahorse/normal",
            "value": 514.09,
            "range": "± 2.77",
            "unit": "ms",
            "extra": "320x256, 30000 iterations, 4 threads; min 510.94 ms, max 517.73 ms, 3 samples; Intel(R) Xeon(R) 6973P-C"
          },
          {
            "name": "render/misiurewicz-1e100/normal",
            "value": 113.29,
            "range": "± 6.45",
            "unit": "ms",
            "extra": "1024x820, 3000 iterations, 4 threads; min 109.94 ms, max 128.14 ms, 9 samples; Intel(R) Xeon(R) 6973P-C"
          },
          {
            "name": "encode/png/full-res",
            "value": 44.96,
            "range": "± 2.4",
            "unit": "ms",
            "extra": "4096x3280, 5369 KiB; min 44.66 ms, max 52.07 ms, 22 samples; Intel(R) Xeon(R) 6973P-C"
          },
          {
            "name": "downsample/lanczos3/full-res",
            "value": 43.74,
            "range": "± 2.86",
            "unit": "ms",
            "extra": "4096x3280 -> 2048x1640; min 43.07 ms, max 54.41 ms, 23 samples; Intel(R) Xeon(R) 6973P-C"
          },
          {
            "name": "auto-iterations/mini-mandelbrot",
            "value": 26.06,
            "range": "± 1.49",
            "unit": "ms",
            "extra": "1024x820 view, chose 96000 iterations; min 25.55 ms, max 30.07 ms, 38 samples; Intel(R) Xeon(R) 6973P-C"
          },
          {
            "name": "auto-iterations/deep-seahorse",
            "value": 83.62,
            "range": "± 0.65",
            "unit": "ms",
            "extra": "1024x820 view, chose 384000 iterations; min 82.48 ms, max 84.50 ms, 12 samples; Intel(R) Xeon(R) 6973P-C"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "marcostraverso2003@gmail.com",
            "name": "Marcos Traverso",
            "username": "mtraverso3"
          },
          "committer": {
            "email": "marcostraverso2003@gmail.com",
            "name": "Marcos Traverso",
            "username": "mtraverso3"
          },
          "distinct": true,
          "id": "016b3b7b52731c3090d38f37bdef6fcf632f64ce",
          "message": "Render the web viewer on the GPU through WebGPU",
          "timestamp": "2026-09-25T16:38:12-05:00",
          "tree_id": "9a6c0385919e1f3a66d59c4193dc201fd9eb9ac9",
          "url": "https://github.com/mtraverso3/mandelbrot/commit/016b3b7b52731c3090d38f37bdef6fcf632f64ce"
        },
        "date": 1790372417598,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "render/mandelbrot/normal",
            "value": 44.47,
            "range": "± 5.17",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 44.01 ms, max 66.25 ms, 22 samples; INTEL(R) XEON(R) PLATINUM 8573C"
          },
          {
            "name": "render/mandelbrot/flat",
            "value": 32.77,
            "range": "± 4.45",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 32.12 ms, max 44.57 ms, 29 samples; INTEL(R) XEON(R) PLATINUM 8573C"
          },
          {
            "name": "render/mini-mandelbrot/normal",
            "value": 608.3,
            "range": "± 1.82",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 604.60 ms, max 608.75 ms, 5 samples; INTEL(R) XEON(R) PLATINUM 8573C"
          },
          {
            "name": "render/mini-mandelbrot/flat",
            "value": 438.82,
            "range": "± 1.59",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 438.15 ms, max 442.18 ms, 5 samples; INTEL(R) XEON(R) PLATINUM 8573C"
          },
          {
            "name": "render/spirals/normal",
            "value": 563.98,
            "range": "± 0.9",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 563.62 ms, max 566.05 ms, 5 samples; INTEL(R) XEON(R) PLATINUM 8573C"
          },
          {
            "name": "render/quad-spiral/normal",
            "value": 395.8,
            "range": "± 1.66",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 391.73 ms, max 396.06 ms, 5 samples; INTEL(R) XEON(R) PLATINUM 8573C"
          },
          {
            "name": "render/mandelbrot/normal/1-thread",
            "value": 101.27,
            "range": "± 0.23",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 1 threads; min 101.12 ms, max 101.99 ms, 10 samples; INTEL(R) XEON(R) PLATINUM 8573C"
          },
          {
            "name": "render/mandelbrot/normal/full-res",
            "value": 552.49,
            "range": "± 3.82",
            "unit": "ms",
            "extra": "4096x3280, 1500 iterations, 4 threads; min 550.47 ms, max 559.39 ms, 3 samples; INTEL(R) XEON(R) PLATINUM 8573C"
          },
          {
            "name": "render/deep-seahorse/normal",
            "value": 611.57,
            "range": "± 2.33",
            "unit": "ms",
            "extra": "320x256, 30000 iterations, 4 threads; min 610.48 ms, max 615.87 ms, 3 samples; INTEL(R) XEON(R) PLATINUM 8573C"
          },
          {
            "name": "render/misiurewicz-1e100/normal",
            "value": 129.65,
            "range": "± 0.94",
            "unit": "ms",
            "extra": "1024x820, 3000 iterations, 4 threads; min 128.46 ms, max 130.67 ms, 8 samples; INTEL(R) XEON(R) PLATINUM 8573C"
          },
          {
            "name": "encode/png/full-res",
            "value": 54.61,
            "range": "± 0.33",
            "unit": "ms",
            "extra": "4096x3280, 5369 KiB; min 54.35 ms, max 55.90 ms, 19 samples; INTEL(R) XEON(R) PLATINUM 8573C"
          },
          {
            "name": "downsample/lanczos3/full-res",
            "value": 49.94,
            "range": "± 0.31",
            "unit": "ms",
            "extra": "4096x3280 -> 2048x1640; min 49.42 ms, max 50.53 ms, 21 samples; INTEL(R) XEON(R) PLATINUM 8573C"
          },
          {
            "name": "auto-iterations/mini-mandelbrot",
            "value": 31.46,
            "range": "± 0.41",
            "unit": "ms",
            "extra": "1024x820 view, chose 96000 iterations; min 30.86 ms, max 32.80 ms, 32 samples; INTEL(R) XEON(R) PLATINUM 8573C"
          },
          {
            "name": "auto-iterations/deep-seahorse",
            "value": 100.61,
            "range": "± 1.42",
            "unit": "ms",
            "extra": "1024x820 view, chose 384000 iterations; min 99.27 ms, max 104.76 ms, 10 samples; INTEL(R) XEON(R) PLATINUM 8573C"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "marcostraverso2003@gmail.com",
            "name": "Marcos Traverso",
            "username": "mtraverso3"
          },
          "committer": {
            "email": "marcostraverso2003@gmail.com",
            "name": "Marcos Traverso",
            "username": "mtraverso3"
          },
          "distinct": true,
          "id": "156616ed47a91194e0b99ca2c62ba1ac60224fd2",
          "message": "Add touch gestures, keyboard controls and high-resolution export",
          "timestamp": "2026-09-25T16:59:30-05:00",
          "tree_id": "c6780278bfd393841fbbad9f0fb64f15e57956ec",
          "url": "https://github.com/mtraverso3/mandelbrot/commit/156616ed47a91194e0b99ca2c62ba1ac60224fd2"
        },
        "date": 1790373690952,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "render/mandelbrot/normal",
            "value": 66.57,
            "range": "± 3.04",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 65.81 ms, max 75.24 ms, 15 samples; Intel(R) Xeon(R) Platinum 8370C CPU @ 2.80GHz"
          },
          {
            "name": "render/mandelbrot/flat",
            "value": 46.65,
            "range": "± 1.59",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 46.52 ms, max 53.98 ms, 22 samples; Intel(R) Xeon(R) Platinum 8370C CPU @ 2.80GHz"
          },
          {
            "name": "render/mini-mandelbrot/normal",
            "value": 976.03,
            "range": "± 36.13",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 973.47 ms, max 1065.84 ms, 5 samples; Intel(R) Xeon(R) Platinum 8370C CPU @ 2.80GHz"
          },
          {
            "name": "render/mini-mandelbrot/flat",
            "value": 694.87,
            "range": "± 2.32",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 693.40 ms, max 700.16 ms, 5 samples; Intel(R) Xeon(R) Platinum 8370C CPU @ 2.80GHz"
          },
          {
            "name": "render/spirals/normal",
            "value": 906.75,
            "range": "± 1.99",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 905.80 ms, max 910.55 ms, 5 samples; Intel(R) Xeon(R) Platinum 8370C CPU @ 2.80GHz"
          },
          {
            "name": "render/quad-spiral/normal",
            "value": 625.48,
            "range": "± 7.32",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 618.95 ms, max 636.82 ms, 5 samples; Intel(R) Xeon(R) Platinum 8370C CPU @ 2.80GHz"
          },
          {
            "name": "render/mandelbrot/normal/1-thread",
            "value": 125.73,
            "range": "± 0.06",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 1 threads; min 125.67 ms, max 125.90 ms, 8 samples; Intel(R) Xeon(R) Platinum 8370C CPU @ 2.80GHz"
          },
          {
            "name": "render/mandelbrot/normal/full-res",
            "value": 823.88,
            "range": "± 3.88",
            "unit": "ms",
            "extra": "4096x3280, 1500 iterations, 4 threads; min 816.18 ms, max 824.86 ms, 3 samples; Intel(R) Xeon(R) Platinum 8370C CPU @ 2.80GHz"
          },
          {
            "name": "render/deep-seahorse/normal",
            "value": 768.59,
            "range": "± 3.57",
            "unit": "ms",
            "extra": "320x256, 30000 iterations, 4 threads; min 768.23 ms, max 775.97 ms, 3 samples; Intel(R) Xeon(R) Platinum 8370C CPU @ 2.80GHz"
          },
          {
            "name": "render/misiurewicz-1e100/normal",
            "value": 166.78,
            "range": "± 1.23",
            "unit": "ms",
            "extra": "1024x820, 3000 iterations, 4 threads; min 165.10 ms, max 168.96 ms, 6 samples; Intel(R) Xeon(R) Platinum 8370C CPU @ 2.80GHz"
          },
          {
            "name": "encode/png/full-res",
            "value": 61.11,
            "range": "± 0.48",
            "unit": "ms",
            "extra": "4096x3280, 5369 KiB; min 60.98 ms, max 62.94 ms, 17 samples; Intel(R) Xeon(R) Platinum 8370C CPU @ 2.80GHz"
          },
          {
            "name": "downsample/lanczos3/full-res",
            "value": 71.75,
            "range": "± 1.97",
            "unit": "ms",
            "extra": "4096x3280 -> 2048x1640; min 71.07 ms, max 79.21 ms, 14 samples; Intel(R) Xeon(R) Platinum 8370C CPU @ 2.80GHz"
          },
          {
            "name": "auto-iterations/mini-mandelbrot",
            "value": 35.54,
            "range": "± 0.72",
            "unit": "ms",
            "extra": "1024x820 view, chose 96000 iterations; min 34.92 ms, max 37.23 ms, 28 samples; Intel(R) Xeon(R) Platinum 8370C CPU @ 2.80GHz"
          },
          {
            "name": "auto-iterations/deep-seahorse",
            "value": 128.08,
            "range": "± 2.45",
            "unit": "ms",
            "extra": "1024x820 view, chose 384000 iterations; min 126.56 ms, max 133.60 ms, 8 samples; Intel(R) Xeon(R) Platinum 8370C CPU @ 2.80GHz"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "marcostraverso2003@gmail.com",
            "name": "Marcos Traverso",
            "username": "mtraverso3"
          },
          "committer": {
            "email": "marcostraverso2003@gmail.com",
            "name": "Marcos Traverso",
            "username": "mtraverso3"
          },
          "distinct": true,
          "id": "9261cb866f86425ecb841a6f3792d1592a34a8bd",
          "message": "Render past zoom 1e30 on the GPU with extended-exponent offsets",
          "timestamp": "2026-09-25T17:13:51-05:00",
          "tree_id": "c01d3c05dc0a81f3805630f0227957c8f0c324ce",
          "url": "https://github.com/mtraverso3/mandelbrot/commit/9261cb866f86425ecb841a6f3792d1592a34a8bd"
        },
        "date": 1790374585498,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "render/mandelbrot/normal",
            "value": 53.62,
            "range": "± 5.67",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 52.41 ms, max 72.31 ms, 18 samples; INTEL(R) XEON(R) PLATINUM 8573C"
          },
          {
            "name": "render/mandelbrot/flat",
            "value": 39.97,
            "range": "± 5.61",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 37.93 ms, max 53.02 ms, 24 samples; INTEL(R) XEON(R) PLATINUM 8573C"
          },
          {
            "name": "render/mini-mandelbrot/normal",
            "value": 726.97,
            "range": "± 3.65",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 719.85 ms, max 730.02 ms, 5 samples; INTEL(R) XEON(R) PLATINUM 8573C"
          },
          {
            "name": "render/mini-mandelbrot/flat",
            "value": 524.33,
            "range": "± 0.63",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 523.68 ms, max 525.55 ms, 5 samples; INTEL(R) XEON(R) PLATINUM 8573C"
          },
          {
            "name": "render/spirals/normal",
            "value": 675.95,
            "range": "± 6.88",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 675.19 ms, max 693.22 ms, 5 samples; INTEL(R) XEON(R) PLATINUM 8573C"
          },
          {
            "name": "render/quad-spiral/normal",
            "value": 462.89,
            "range": "± 5.59",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 462.37 ms, max 475.84 ms, 5 samples; INTEL(R) XEON(R) PLATINUM 8573C"
          },
          {
            "name": "render/mandelbrot/normal/1-thread",
            "value": 121.46,
            "range": "± 0.42",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 1 threads; min 120.35 ms, max 122.04 ms, 9 samples; INTEL(R) XEON(R) PLATINUM 8573C"
          },
          {
            "name": "render/mandelbrot/normal/full-res",
            "value": 661.9,
            "range": "± 3.11",
            "unit": "ms",
            "extra": "4096x3280, 1500 iterations, 4 threads; min 658.04 ms, max 665.66 ms, 3 samples; INTEL(R) XEON(R) PLATINUM 8573C"
          },
          {
            "name": "render/deep-seahorse/normal",
            "value": 733.85,
            "range": "± 2.74",
            "unit": "ms",
            "extra": "320x256, 30000 iterations, 4 threads; min 732.72 ms, max 739.02 ms, 3 samples; INTEL(R) XEON(R) PLATINUM 8573C"
          },
          {
            "name": "render/misiurewicz-1e100/normal",
            "value": 155.47,
            "range": "± 0.85",
            "unit": "ms",
            "extra": "1024x820, 3000 iterations, 4 threads; min 153.87 ms, max 156.38 ms, 7 samples; INTEL(R) XEON(R) PLATINUM 8573C"
          },
          {
            "name": "encode/png/full-res",
            "value": 64.82,
            "range": "± 0.68",
            "unit": "ms",
            "extra": "4096x3280, 5369 KiB; min 63.88 ms, max 66.21 ms, 16 samples; INTEL(R) XEON(R) PLATINUM 8573C"
          },
          {
            "name": "downsample/lanczos3/full-res",
            "value": 59.64,
            "range": "± 1.08",
            "unit": "ms",
            "extra": "4096x3280 -> 2048x1640; min 58.63 ms, max 63.72 ms, 17 samples; INTEL(R) XEON(R) PLATINUM 8573C"
          },
          {
            "name": "auto-iterations/mini-mandelbrot",
            "value": 37.12,
            "range": "± 0.38",
            "unit": "ms",
            "extra": "1024x820 view, chose 96000 iterations; min 36.47 ms, max 37.90 ms, 27 samples; INTEL(R) XEON(R) PLATINUM 8573C"
          },
          {
            "name": "auto-iterations/deep-seahorse",
            "value": 118.82,
            "range": "± 0.7",
            "unit": "ms",
            "extra": "1024x820 view, chose 384000 iterations; min 118.62 ms, max 120.88 ms, 9 samples; INTEL(R) XEON(R) PLATINUM 8573C"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "marcostraverso2003@gmail.com",
            "name": "Marcos Traverso",
            "username": "mtraverso3"
          },
          "committer": {
            "email": "marcostraverso2003@gmail.com",
            "name": "Marcos Traverso",
            "username": "mtraverso3"
          },
          "distinct": true,
          "id": "c3a7eaac725c890bec542f4015dcac7ba2be7d56",
          "message": "Choose auto iteration limits on the GPU",
          "timestamp": "2026-09-25T17:28:56-05:00",
          "tree_id": "21b95d2d6c7e63c189ed04a5914f174bb151334c",
          "url": "https://github.com/mtraverso3/mandelbrot/commit/c3a7eaac725c890bec542f4015dcac7ba2be7d56"
        },
        "date": 1790375466370,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "render/mandelbrot/normal",
            "value": 46.92,
            "range": "± 2",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 45.67 ms, max 51.66 ms, 21 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/mandelbrot/flat",
            "value": 34.63,
            "range": "± 0.82",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 34.44 ms, max 37.06 ms, 29 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/mini-mandelbrot/normal",
            "value": 634.67,
            "range": "± 0.45",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 634.59 ms, max 635.79 ms, 5 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/mini-mandelbrot/flat",
            "value": 501.96,
            "range": "± 20.67",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 499.35 ms, max 547.12 ms, 5 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/spirals/normal",
            "value": 591.52,
            "range": "± 0.77",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 591.00 ms, max 592.91 ms, 5 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/quad-spiral/normal",
            "value": 408.03,
            "range": "± 3.53",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 405.97 ms, max 416.09 ms, 5 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/mandelbrot/normal/1-thread",
            "value": 103.13,
            "range": "± 0.39",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 1 threads; min 102.91 ms, max 104.35 ms, 10 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/mandelbrot/normal/full-res",
            "value": 572.18,
            "range": "± 5.61",
            "unit": "ms",
            "extra": "4096x3280, 1500 iterations, 4 threads; min 571.48 ms, max 583.71 ms, 3 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/deep-seahorse/normal",
            "value": 500.57,
            "range": "± 3.33",
            "unit": "ms",
            "extra": "320x256, 30000 iterations, 4 threads; min 500.46 ms, max 507.58 ms, 3 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/misiurewicz-1e100/normal",
            "value": 120.02,
            "range": "± 0.92",
            "unit": "ms",
            "extra": "1024x820, 3000 iterations, 4 threads; min 118.27 ms, max 120.97 ms, 9 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "encode/png/full-res",
            "value": 45.77,
            "range": "± 0.19",
            "unit": "ms",
            "extra": "4096x3280, 5369 KiB; min 45.67 ms, max 46.53 ms, 22 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "downsample/lanczos3/full-res",
            "value": 48.26,
            "range": "± 4.33",
            "unit": "ms",
            "extra": "4096x3280 -> 2048x1640; min 47.89 ms, max 68.40 ms, 21 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "auto-iterations/mini-mandelbrot",
            "value": 31.22,
            "range": "± 0.74",
            "unit": "ms",
            "extra": "1024x820 view, chose 96000 iterations; min 29.67 ms, max 32.35 ms, 33 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "auto-iterations/deep-seahorse",
            "value": 86.12,
            "range": "± 0.89",
            "unit": "ms",
            "extra": "1024x820 view, chose 384000 iterations; min 85.31 ms, max 88.72 ms, 12 samples; AMD EPYC 9V74 80-Core Processor"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "marcostraverso2003@gmail.com",
            "name": "Marcos Traverso",
            "username": "mtraverso3"
          },
          "committer": {
            "email": "marcostraverso2003@gmail.com",
            "name": "Marcos Traverso",
            "username": "mtraverso3"
          },
          "distinct": true,
          "id": "524993e7e1ce69b653804f6216186f9ba3d79426",
          "message": "Fix the auto zoom stalling short of its next keyframe",
          "timestamp": "2026-09-25T18:41:19-05:00",
          "tree_id": "9898c006f74dbd3c066d82331d3ab21cf83dd78c",
          "url": "https://github.com/mtraverso3/mandelbrot/commit/524993e7e1ce69b653804f6216186f9ba3d79426"
        },
        "date": 1790379812461,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "render/mandelbrot/normal",
            "value": 54.28,
            "range": "± 4.63",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 51.45 ms, max 71.13 ms, 19 samples; INTEL(R) XEON(R) PLATINUM 8573C"
          },
          {
            "name": "render/mandelbrot/flat",
            "value": 37.82,
            "range": "± 0.85",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 37.40 ms, max 40.17 ms, 27 samples; INTEL(R) XEON(R) PLATINUM 8573C"
          },
          {
            "name": "render/mini-mandelbrot/normal",
            "value": 713.31,
            "range": "± 3.19",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 709.45 ms, max 718.22 ms, 5 samples; INTEL(R) XEON(R) PLATINUM 8573C"
          },
          {
            "name": "render/mini-mandelbrot/flat",
            "value": 515.84,
            "range": "± 2.08",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 514.66 ms, max 520.30 ms, 5 samples; INTEL(R) XEON(R) PLATINUM 8573C"
          },
          {
            "name": "render/spirals/normal",
            "value": 666.62,
            "range": "± 4.56",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 661.68 ms, max 675.70 ms, 5 samples; INTEL(R) XEON(R) PLATINUM 8573C"
          },
          {
            "name": "render/quad-spiral/normal",
            "value": 454.4,
            "range": "± 1.91",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 451.12 ms, max 456.02 ms, 5 samples; INTEL(R) XEON(R) PLATINUM 8573C"
          },
          {
            "name": "render/mandelbrot/normal/1-thread",
            "value": 119.32,
            "range": "± 0.56",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 1 threads; min 118.65 ms, max 120.52 ms, 9 samples; INTEL(R) XEON(R) PLATINUM 8573C"
          },
          {
            "name": "render/mandelbrot/normal/full-res",
            "value": 654.82,
            "range": "± 5.29",
            "unit": "ms",
            "extra": "4096x3280, 1500 iterations, 4 threads; min 647.41 ms, max 660.34 ms, 3 samples; INTEL(R) XEON(R) PLATINUM 8573C"
          },
          {
            "name": "render/deep-seahorse/normal",
            "value": 717.5,
            "range": "± 3.1",
            "unit": "ms",
            "extra": "320x256, 30000 iterations, 4 threads; min 714.89 ms, max 722.37 ms, 3 samples; INTEL(R) XEON(R) PLATINUM 8573C"
          },
          {
            "name": "render/misiurewicz-1e100/normal",
            "value": 153.11,
            "range": "± 0.93",
            "unit": "ms",
            "extra": "1024x820, 3000 iterations, 4 threads; min 151.64 ms, max 154.13 ms, 7 samples; INTEL(R) XEON(R) PLATINUM 8573C"
          },
          {
            "name": "encode/png/full-res",
            "value": 63.41,
            "range": "± 0.42",
            "unit": "ms",
            "extra": "4096x3280, 5369 KiB; min 62.75 ms, max 64.73 ms, 16 samples; INTEL(R) XEON(R) PLATINUM 8573C"
          },
          {
            "name": "downsample/lanczos3/full-res",
            "value": 56.51,
            "range": "± 0.99",
            "unit": "ms",
            "extra": "4096x3280 -> 2048x1640; min 55.70 ms, max 60.32 ms, 18 samples; INTEL(R) XEON(R) PLATINUM 8573C"
          },
          {
            "name": "auto-iterations/mini-mandelbrot",
            "value": 37.03,
            "range": "± 1.73",
            "unit": "ms",
            "extra": "1024x820 view, chose 96000 iterations; min 36.19 ms, max 45.26 ms, 27 samples; INTEL(R) XEON(R) PLATINUM 8573C"
          },
          {
            "name": "auto-iterations/deep-seahorse",
            "value": 116.21,
            "range": "± 0.59",
            "unit": "ms",
            "extra": "1024x820 view, chose 384000 iterations; min 115.52 ms, max 117.12 ms, 9 samples; INTEL(R) XEON(R) PLATINUM 8573C"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "marcostraverso2003@gmail.com",
            "name": "Marcos Traverso",
            "username": "mtraverso3"
          },
          "committer": {
            "email": "marcostraverso2003@gmail.com",
            "name": "Marcos Traverso",
            "username": "mtraverso3"
          },
          "distinct": true,
          "id": "d31ffa3f001d57d64943eb41363d492c027ba865",
          "message": "Keep colors consistent while zooming in the web viewer",
          "timestamp": "2026-09-25T18:58:30-05:00",
          "tree_id": "172141bbf86d783370bab6900502150e8a266d2c",
          "url": "https://github.com/mtraverso3/mandelbrot/commit/d31ffa3f001d57d64943eb41363d492c027ba865"
        },
        "date": 1790380860438,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "render/mandelbrot/normal",
            "value": 67.11,
            "range": "± 5.04",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 66.02 ms, max 81.47 ms, 15 samples; Intel(R) Xeon(R) Platinum 8370C CPU @ 2.80GHz"
          },
          {
            "name": "render/mandelbrot/flat",
            "value": 47.01,
            "range": "± 0.93",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 46.86 ms, max 50.07 ms, 22 samples; Intel(R) Xeon(R) Platinum 8370C CPU @ 2.80GHz"
          },
          {
            "name": "render/mini-mandelbrot/normal",
            "value": 981.64,
            "range": "± 41.12",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 977.63 ms, max 1083.07 ms, 5 samples; Intel(R) Xeon(R) Platinum 8370C CPU @ 2.80GHz"
          },
          {
            "name": "render/mini-mandelbrot/flat",
            "value": 696.77,
            "range": "± 0.83",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 695.63 ms, max 697.89 ms, 5 samples; Intel(R) Xeon(R) Platinum 8370C CPU @ 2.80GHz"
          },
          {
            "name": "render/spirals/normal",
            "value": 908.03,
            "range": "± 3.79",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 907.47 ms, max 917.40 ms, 5 samples; Intel(R) Xeon(R) Platinum 8370C CPU @ 2.80GHz"
          },
          {
            "name": "render/quad-spiral/normal",
            "value": 627.1,
            "range": "± 4.56",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 619.62 ms, max 631.40 ms, 5 samples; Intel(R) Xeon(R) Platinum 8370C CPU @ 2.80GHz"
          },
          {
            "name": "render/mandelbrot/normal/1-thread",
            "value": 126.72,
            "range": "± 0.26",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 1 threads; min 126.35 ms, max 127.35 ms, 8 samples; Intel(R) Xeon(R) Platinum 8370C CPU @ 2.80GHz"
          },
          {
            "name": "render/mandelbrot/normal/full-res",
            "value": 818.8,
            "range": "± 5.18",
            "unit": "ms",
            "extra": "4096x3280, 1500 iterations, 4 threads; min 815.48 ms, max 827.76 ms, 3 samples; Intel(R) Xeon(R) Platinum 8370C CPU @ 2.80GHz"
          },
          {
            "name": "render/deep-seahorse/normal",
            "value": 782.35,
            "range": "± 4.23",
            "unit": "ms",
            "extra": "320x256, 30000 iterations, 4 threads; min 780.97 ms, max 790.56 ms, 3 samples; Intel(R) Xeon(R) Platinum 8370C CPU @ 2.80GHz"
          },
          {
            "name": "render/misiurewicz-1e100/normal",
            "value": 167.95,
            "range": "± 0.4",
            "unit": "ms",
            "extra": "1024x820, 3000 iterations, 4 threads; min 167.11 ms, max 168.26 ms, 6 samples; Intel(R) Xeon(R) Platinum 8370C CPU @ 2.80GHz"
          },
          {
            "name": "encode/png/full-res",
            "value": 61.91,
            "range": "± 0.39",
            "unit": "ms",
            "extra": "4096x3280, 5369 KiB; min 61.59 ms, max 63.33 ms, 17 samples; Intel(R) Xeon(R) Platinum 8370C CPU @ 2.80GHz"
          },
          {
            "name": "downsample/lanczos3/full-res",
            "value": 72.51,
            "range": "± 0.57",
            "unit": "ms",
            "extra": "4096x3280 -> 2048x1640; min 71.04 ms, max 73.04 ms, 14 samples; Intel(R) Xeon(R) Platinum 8370C CPU @ 2.80GHz"
          },
          {
            "name": "auto-iterations/mini-mandelbrot",
            "value": 35.42,
            "range": "± 0.31",
            "unit": "ms",
            "extra": "1024x820 view, chose 96000 iterations; min 35.00 ms, max 36.13 ms, 29 samples; Intel(R) Xeon(R) Platinum 8370C CPU @ 2.80GHz"
          },
          {
            "name": "auto-iterations/deep-seahorse",
            "value": 126.66,
            "range": "± 3.13",
            "unit": "ms",
            "extra": "1024x820 view, chose 384000 iterations; min 125.20 ms, max 135.15 ms, 8 samples; Intel(R) Xeon(R) Platinum 8370C CPU @ 2.80GHz"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "marcostraverso2003@gmail.com",
            "name": "Marcos Traverso",
            "username": "mtraverso3"
          },
          "committer": {
            "email": "marcostraverso2003@gmail.com",
            "name": "Marcos Traverso",
            "username": "mtraverso3"
          },
          "distinct": true,
          "id": "e909ed30706a276dab8600d247b7d245df0030b3",
          "message": "Smooth the auto zoom's turns and speed changes",
          "timestamp": "2026-09-25T19:12:31-05:00",
          "tree_id": "b860627b2bcd8df0fcf7966a63428a0d2a08d051",
          "url": "https://github.com/mtraverso3/mandelbrot/commit/e909ed30706a276dab8600d247b7d245df0030b3"
        },
        "date": 1790381651159,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "render/mandelbrot/normal",
            "value": 47.37,
            "range": "± 3.04",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 45.71 ms, max 58.28 ms, 21 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/mandelbrot/flat",
            "value": 35.56,
            "range": "± 1.37",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 34.30 ms, max 40.01 ms, 29 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/mini-mandelbrot/normal",
            "value": 634.96,
            "range": "± 8.4",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 633.15 ms, max 655.36 ms, 5 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/mini-mandelbrot/flat",
            "value": 502.31,
            "range": "± 19.7",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 499.20 ms, max 551.03 ms, 5 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/spirals/normal",
            "value": 590.96,
            "range": "± 2.09",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 589.96 ms, max 595.57 ms, 5 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/quad-spiral/normal",
            "value": 403.95,
            "range": "± 0.23",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 403.68 ms, max 404.29 ms, 5 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/mandelbrot/normal/1-thread",
            "value": 103.09,
            "range": "± 0.09",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 1 threads; min 102.91 ms, max 103.16 ms, 10 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/mandelbrot/normal/full-res",
            "value": 574.28,
            "range": "± 1.44",
            "unit": "ms",
            "extra": "4096x3280, 1500 iterations, 4 threads; min 571.33 ms, max 574.49 ms, 3 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/deep-seahorse/normal",
            "value": 511.34,
            "range": "± 4.96",
            "unit": "ms",
            "extra": "320x256, 30000 iterations, 4 threads; min 502.10 ms, max 513.55 ms, 3 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/misiurewicz-1e100/normal",
            "value": 119.32,
            "range": "± 0.58",
            "unit": "ms",
            "extra": "1024x820, 3000 iterations, 4 threads; min 118.41 ms, max 120.13 ms, 9 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "encode/png/full-res",
            "value": 45.97,
            "range": "± 0.26",
            "unit": "ms",
            "extra": "4096x3280, 5369 KiB; min 45.83 ms, max 46.81 ms, 22 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "downsample/lanczos3/full-res",
            "value": 48.22,
            "range": "± 0.57",
            "unit": "ms",
            "extra": "4096x3280 -> 2048x1640; min 47.87 ms, max 50.60 ms, 21 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "auto-iterations/mini-mandelbrot",
            "value": 30.73,
            "range": "± 0.7",
            "unit": "ms",
            "extra": "1024x820 view, chose 96000 iterations; min 28.96 ms, max 32.18 ms, 33 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "auto-iterations/deep-seahorse",
            "value": 87.09,
            "range": "± 0.58",
            "unit": "ms",
            "extra": "1024x820 view, chose 384000 iterations; min 85.97 ms, max 87.68 ms, 12 samples; AMD EPYC 9V74 80-Core Processor"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "marcostraverso2003@gmail.com",
            "name": "Marcos Traverso",
            "username": "mtraverso3"
          },
          "committer": {
            "email": "marcostraverso2003@gmail.com",
            "name": "Marcos Traverso",
            "username": "mtraverso3"
          },
          "distinct": true,
          "id": "2067ea1094bc715a5407caf23f286c33734554a0",
          "message": "Declutter the web viewer's controls",
          "timestamp": "2026-09-29T01:39:43-05:00",
          "tree_id": "e32dec8991bce88088b319f1976a60493fecfd62",
          "url": "https://github.com/mtraverso3/mandelbrot/commit/2067ea1094bc715a5407caf23f286c33734554a0"
        },
        "date": 1790664072668,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "render/mandelbrot/normal",
            "value": 46.25,
            "range": "± 2.05",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 45.58 ms, max 52.69 ms, 22 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/mandelbrot/flat",
            "value": 34.43,
            "range": "± 0.72",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 34.29 ms, max 36.91 ms, 29 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/mini-mandelbrot/normal",
            "value": 633,
            "range": "± 34.45",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 632.73 ms, max 719.20 ms, 5 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/mini-mandelbrot/flat",
            "value": 499.96,
            "range": "± 2.06",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 498.65 ms, max 504.30 ms, 5 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/spirals/normal",
            "value": 595.73,
            "range": "± 7.03",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 588.78 ms, max 607.38 ms, 5 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/quad-spiral/normal",
            "value": 404.2,
            "range": "± 5.85",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 402.94 ms, max 416.25 ms, 5 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/mandelbrot/normal/1-thread",
            "value": 102.9,
            "range": "± 0.1",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 1 threads; min 102.83 ms, max 103.10 ms, 10 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/mandelbrot/normal/full-res",
            "value": 580.01,
            "range": "± 4.01",
            "unit": "ms",
            "extra": "4096x3280, 1500 iterations, 4 threads; min 571.64 ms, max 580.26 ms, 3 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/deep-seahorse/normal",
            "value": 502.1,
            "range": "± 2.37",
            "unit": "ms",
            "extra": "320x256, 30000 iterations, 4 threads; min 500.50 ms, max 506.14 ms, 3 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/misiurewicz-1e100/normal",
            "value": 119.2,
            "range": "± 0.48",
            "unit": "ms",
            "extra": "1024x820, 3000 iterations, 4 threads; min 118.35 ms, max 119.75 ms, 9 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "encode/png/full-res",
            "value": 45.85,
            "range": "± 0.36",
            "unit": "ms",
            "extra": "4096x3280, 5369 KiB; min 45.73 ms, max 47.53 ms, 22 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "downsample/lanczos3/full-res",
            "value": 46.68,
            "range": "± 0.16",
            "unit": "ms",
            "extra": "4096x3280 -> 2048x1640; min 46.39 ms, max 47.04 ms, 22 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "auto-iterations/mini-mandelbrot",
            "value": 31.16,
            "range": "± 0.76",
            "unit": "ms",
            "extra": "1024x820 view, chose 96000 iterations; min 29.20 ms, max 31.94 ms, 33 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "auto-iterations/deep-seahorse",
            "value": 86.88,
            "range": "± 0.77",
            "unit": "ms",
            "extra": "1024x820 view, chose 384000 iterations; min 85.86 ms, max 88.66 ms, 12 samples; AMD EPYC 9V74 80-Core Processor"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "marcostraverso2003@gmail.com",
            "name": "Marcos Traverso",
            "username": "mtraverso3"
          },
          "committer": {
            "email": "marcostraverso2003@gmail.com",
            "name": "Marcos Traverso",
            "username": "mtraverso3"
          },
          "distinct": true,
          "id": "ceddf4dd17d82c37a0feb677bd3b0934638cd94e",
          "message": "Simplify the README",
          "timestamp": "2026-09-29T01:42:59-05:00",
          "tree_id": "f95eb553266142275775cc19390f0dca942cd8fc",
          "url": "https://github.com/mtraverso3/mandelbrot/commit/ceddf4dd17d82c37a0feb677bd3b0934638cd94e"
        },
        "date": 1790664282136,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "render/mandelbrot/normal",
            "value": 57.6,
            "range": "± 7.06",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 56.63 ms, max 79.20 ms, 17 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mandelbrot/flat",
            "value": 42.42,
            "range": "± 0.65",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 42.07 ms, max 44.33 ms, 24 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mini-mandelbrot/normal",
            "value": 795.75,
            "range": "± 40.48",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 790.89 ms, max 896.25 ms, 5 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mini-mandelbrot/flat",
            "value": 606.52,
            "range": "± 1.85",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 603.29 ms, max 608.48 ms, 5 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/spirals/normal",
            "value": 737.45,
            "range": "± 9.77",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 736.95 ms, max 760.36 ms, 5 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/quad-spiral/normal",
            "value": 502.93,
            "range": "± 6.15",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 501.62 ms, max 514.92 ms, 5 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mandelbrot/normal/1-thread",
            "value": 125.19,
            "range": "± 0.67",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 1 threads; min 125.10 ms, max 127.18 ms, 8 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mandelbrot/normal/full-res",
            "value": 707.61,
            "range": "± 11.31",
            "unit": "ms",
            "extra": "4096x3280, 1500 iterations, 4 threads; min 707.20 ms, max 731.39 ms, 3 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/deep-seahorse/normal",
            "value": 707.84,
            "range": "± 4.54",
            "unit": "ms",
            "extra": "320x256, 30000 iterations, 4 threads; min 698.25 ms, max 707.91 ms, 3 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/misiurewicz-1e100/normal",
            "value": 149.55,
            "range": "± 1.09",
            "unit": "ms",
            "extra": "1024x820, 3000 iterations, 4 threads; min 147.18 ms, max 151.16 ms, 7 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "encode/png/full-res",
            "value": 55.9,
            "range": "± 1.16",
            "unit": "ms",
            "extra": "4096x3280, 5369 KiB; min 55.77 ms, max 60.76 ms, 18 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "downsample/lanczos3/full-res",
            "value": 58.85,
            "range": "± 0.49",
            "unit": "ms",
            "extra": "4096x3280 -> 2048x1640; min 58.43 ms, max 60.17 ms, 17 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "auto-iterations/mini-mandelbrot",
            "value": 34.68,
            "range": "± 0.35",
            "unit": "ms",
            "extra": "1024x820 view, chose 96000 iterations; min 34.02 ms, max 35.26 ms, 29 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "auto-iterations/deep-seahorse",
            "value": 113.77,
            "range": "± 1.04",
            "unit": "ms",
            "extra": "1024x820 view, chose 384000 iterations; min 112.56 ms, max 115.48 ms, 9 samples; AMD EPYC 7763 64-Core Processor"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "marcostraverso2003@gmail.com",
            "name": "Marcos Traverso",
            "username": "mtraverso3"
          },
          "committer": {
            "email": "marcostraverso2003@gmail.com",
            "name": "Marcos Traverso",
            "username": "mtraverso3"
          },
          "distinct": true,
          "id": "ee77602c0fdc7ed8ed9339a6d74b03e8e5c1ab48",
          "message": "Add more presets",
          "timestamp": "2026-09-29T01:53:20-05:00",
          "tree_id": "9ccd2edc39fa838ef16589eb723dd5543735c302",
          "url": "https://github.com/mtraverso3/mandelbrot/commit/ee77602c0fdc7ed8ed9339a6d74b03e8e5c1ab48"
        },
        "date": 1790664939153,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "render/mandelbrot/normal",
            "value": 60.33,
            "range": "± 5.22",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 57.84 ms, max 76.97 ms, 17 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/mandelbrot/flat",
            "value": 46.64,
            "range": "± 6.98",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 44.15 ms, max 62.07 ms, 20 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/mini-mandelbrot/normal",
            "value": 811.31,
            "range": "± 0.91",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 809.77 ms, max 812.32 ms, 5 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/mini-mandelbrot/flat",
            "value": 645.34,
            "range": "± 9.65",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 640.20 ms, max 663.33 ms, 5 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/spirals/normal",
            "value": 772.53,
            "range": "± 7.32",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 758.41 ms, max 781.11 ms, 5 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/quad-spiral/normal",
            "value": 517.47,
            "range": "± 1.12",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 515.60 ms, max 519.14 ms, 5 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/mandelbrot/normal/1-thread",
            "value": 132.05,
            "range": "± 0.55",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 1 threads; min 131.97 ms, max 133.69 ms, 8 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/mandelbrot/normal/full-res",
            "value": 726.02,
            "range": "± 0.59",
            "unit": "ms",
            "extra": "4096x3280, 1500 iterations, 4 threads; min 725.09 ms, max 726.50 ms, 3 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/deep-seahorse/normal",
            "value": 652.1,
            "range": "± 5.11",
            "unit": "ms",
            "extra": "320x256, 30000 iterations, 4 threads; min 644.87 ms, max 657.33 ms, 3 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/misiurewicz-1e100/normal",
            "value": 154.39,
            "range": "± 0.51",
            "unit": "ms",
            "extra": "1024x820, 3000 iterations, 4 threads; min 153.05 ms, max 154.78 ms, 7 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "encode/png/full-res",
            "value": 57.41,
            "range": "± 0.23",
            "unit": "ms",
            "extra": "4096x3280, 5369 KiB; min 57.21 ms, max 58.30 ms, 18 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "downsample/lanczos3/full-res",
            "value": 61.07,
            "range": "± 0.21",
            "unit": "ms",
            "extra": "4096x3280 -> 2048x1640; min 60.62 ms, max 61.38 ms, 17 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "auto-iterations/mini-mandelbrot",
            "value": 38.79,
            "range": "± 0.91",
            "unit": "ms",
            "extra": "1024x820 view, chose 96000 iterations; min 37.22 ms, max 40.35 ms, 26 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "auto-iterations/deep-seahorse",
            "value": 111.61,
            "range": "± 1.04",
            "unit": "ms",
            "extra": "1024x820 view, chose 384000 iterations; min 109.86 ms, max 112.95 ms, 9 samples; AMD EPYC 9V74 80-Core Processor"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "marcostraverso2003@gmail.com",
            "name": "Marcos Traverso",
            "username": "mtraverso3"
          },
          "committer": {
            "email": "marcostraverso2003@gmail.com",
            "name": "Marcos Traverso",
            "username": "mtraverso3"
          },
          "distinct": true,
          "id": "f30e2f690e8b46622785fa1913caefb971225a33",
          "message": "Add color palettes to the CLI and web viewer",
          "timestamp": "2026-09-29T02:09:00-05:00",
          "tree_id": "52193f61058f623a43ea123e1c64162327c4e4b2",
          "url": "https://github.com/mtraverso3/mandelbrot/commit/f30e2f690e8b46622785fa1913caefb971225a33"
        },
        "date": 1790665910486,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "render/mandelbrot/normal",
            "value": 57.88,
            "range": "± 5.16",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 56.76 ms, max 79.26 ms, 17 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mandelbrot/flat",
            "value": 45.9,
            "range": "± 7.43",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 41.96 ms, max 66.12 ms, 21 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mini-mandelbrot/normal",
            "value": 793.57,
            "range": "± 2.28",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 791.06 ms, max 797.87 ms, 5 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mini-mandelbrot/flat",
            "value": 605.09,
            "range": "± 1.75",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 603.95 ms, max 608.25 ms, 5 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/spirals/normal",
            "value": 738.99,
            "range": "± 7.7",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 737.43 ms, max 758.04 ms, 5 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/quad-spiral/normal",
            "value": 502.06,
            "range": "± 5.82",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 501.57 ms, max 516.40 ms, 5 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mandelbrot/normal/1-thread",
            "value": 125.15,
            "range": "± 0.5",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 1 threads; min 124.92 ms, max 126.46 ms, 8 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mandelbrot/normal/full-res",
            "value": 711.65,
            "range": "± 0.99",
            "unit": "ms",
            "extra": "4096x3280, 1500 iterations, 4 threads; min 711.54 ms, max 713.70 ms, 3 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/deep-seahorse/normal",
            "value": 714.68,
            "range": "± 7.6",
            "unit": "ms",
            "extra": "320x256, 30000 iterations, 4 threads; min 704.26 ms, max 722.82 ms, 3 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/misiurewicz-1e100/normal",
            "value": 147.9,
            "range": "± 1.24",
            "unit": "ms",
            "extra": "1024x820, 3000 iterations, 4 threads; min 147.21 ms, max 150.65 ms, 7 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "encode/png/full-res",
            "value": 54.48,
            "range": "± 0.55",
            "unit": "ms",
            "extra": "4096x3280, 5369 KiB; min 54.35 ms, max 56.66 ms, 19 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "downsample/lanczos3/full-res",
            "value": 58.69,
            "range": "± 0.64",
            "unit": "ms",
            "extra": "4096x3280 -> 2048x1640; min 58.34 ms, max 60.65 ms, 17 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "auto-iterations/mini-mandelbrot",
            "value": 34.54,
            "range": "± 0.46",
            "unit": "ms",
            "extra": "1024x820 view, chose 96000 iterations; min 33.72 ms, max 35.46 ms, 29 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "auto-iterations/deep-seahorse",
            "value": 114.33,
            "range": "± 0.56",
            "unit": "ms",
            "extra": "1024x820 view, chose 384000 iterations; min 113.94 ms, max 115.61 ms, 9 samples; AMD EPYC 7763 64-Core Processor"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "marcostraverso2003@gmail.com",
            "name": "Marcos Traverso",
            "username": "mtraverso3"
          },
          "committer": {
            "email": "marcostraverso2003@gmail.com",
            "name": "Marcos Traverso",
            "username": "mtraverso3"
          },
          "distinct": true,
          "id": "7d56a02b9f0211d767d87c4636eda954d092fa92",
          "message": "Add social preview metadata",
          "timestamp": "2026-09-29T03:14:28-05:00",
          "tree_id": "db9d6df41a590400c2a892dae545f09a3e189815",
          "url": "https://github.com/mtraverso3/mandelbrot/commit/7d56a02b9f0211d767d87c4636eda954d092fa92"
        },
        "date": 1790669774342,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "render/mandelbrot/normal",
            "value": 59.34,
            "range": "± 8.38",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 56.93 ms, max 80.79 ms, 17 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mandelbrot/flat",
            "value": 42.35,
            "range": "± 1.02",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 41.98 ms, max 44.64 ms, 24 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mini-mandelbrot/normal",
            "value": 791.54,
            "range": "± 48.89",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 791.01 ms, max 916.43 ms, 5 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mini-mandelbrot/flat",
            "value": 604.71,
            "range": "± 1.94",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 604.19 ms, max 608.90 ms, 5 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/spirals/normal",
            "value": 741.62,
            "range": "± 2.13",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 738.05 ms, max 743.59 ms, 5 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/quad-spiral/normal",
            "value": 503.07,
            "range": "± 1.18",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 501.75 ms, max 505.01 ms, 5 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mandelbrot/normal/1-thread",
            "value": 125.31,
            "range": "± 0.09",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 1 threads; min 125.15 ms, max 125.39 ms, 8 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mandelbrot/normal/full-res",
            "value": 719.64,
            "range": "± 3.16",
            "unit": "ms",
            "extra": "4096x3280, 1500 iterations, 4 threads; min 713.87 ms, max 721.22 ms, 3 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/deep-seahorse/normal",
            "value": 701.44,
            "range": "± 2",
            "unit": "ms",
            "extra": "320x256, 30000 iterations, 4 threads; min 698.94 ms, max 703.83 ms, 3 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/misiurewicz-1e100/normal",
            "value": 150.09,
            "range": "± 0.2",
            "unit": "ms",
            "extra": "1024x820, 3000 iterations, 4 threads; min 149.66 ms, max 150.22 ms, 7 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "encode/png/full-res",
            "value": 54.74,
            "range": "± 0.33",
            "unit": "ms",
            "extra": "4096x3280, 5369 KiB; min 54.61 ms, max 55.90 ms, 19 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "downsample/lanczos3/full-res",
            "value": 57.1,
            "range": "± 0.46",
            "unit": "ms",
            "extra": "4096x3280 -> 2048x1640; min 56.72 ms, max 58.83 ms, 18 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "auto-iterations/mini-mandelbrot",
            "value": 34.29,
            "range": "± 0.55",
            "unit": "ms",
            "extra": "1024x820 view, chose 96000 iterations; min 33.63 ms, max 36.49 ms, 30 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "auto-iterations/deep-seahorse",
            "value": 115.17,
            "range": "± 0.81",
            "unit": "ms",
            "extra": "1024x820 view, chose 384000 iterations; min 114.51 ms, max 117.15 ms, 9 samples; AMD EPYC 7763 64-Core Processor"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "marcostraverso2003@gmail.com",
            "name": "Marcos Traverso",
            "username": "mtraverso3"
          },
          "committer": {
            "email": "marcostraverso2003@gmail.com",
            "name": "Marcos Traverso",
            "username": "mtraverso3"
          },
          "distinct": true,
          "id": "3af4f4be3eaea50ad91d5b75f499fff943d16f6e",
          "message": "Keep refining detailed pixels while the view is idle",
          "timestamp": "2026-09-29T12:56:40-05:00",
          "tree_id": "5289046e965391aa66ce9493cb354f8a3fbcf160",
          "url": "https://github.com/mtraverso3/mandelbrot/commit/3af4f4be3eaea50ad91d5b75f499fff943d16f6e"
        },
        "date": 1790704728993,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "render/mandelbrot/normal",
            "value": 37.72,
            "range": "± 2.56",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 36.52 ms, max 48.60 ms, 26 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/mandelbrot/flat",
            "value": 27.01,
            "range": "± 1.35",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 26.36 ms, max 34.51 ms, 37 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/mini-mandelbrot/normal",
            "value": 539.52,
            "range": "± 24.13",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 534.16 ms, max 597.52 ms, 5 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/mini-mandelbrot/flat",
            "value": 390.33,
            "range": "± 0.76",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 389.42 ms, max 391.71 ms, 5 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/spirals/normal",
            "value": 504.13,
            "range": "± 13.94",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 482.96 ms, max 518.74 ms, 5 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/quad-spiral/normal",
            "value": 333.65,
            "range": "± 1.32",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 331.14 ms, max 335.00 ms, 5 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/mandelbrot/normal/1-thread",
            "value": 82.91,
            "range": "± 1.85",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 1 threads; min 80.09 ms, max 87.72 ms, 13 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/mandelbrot/normal/full-res",
            "value": 456.83,
            "range": "± 3.93",
            "unit": "ms",
            "extra": "4096x3280, 1500 iterations, 4 threads; min 448.66 ms, max 457.16 ms, 3 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/deep-seahorse/normal",
            "value": 426.24,
            "range": "± 5.38",
            "unit": "ms",
            "extra": "320x256, 30000 iterations, 4 threads; min 416.41 ms, max 428.93 ms, 3 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/misiurewicz-1e100/normal",
            "value": 107.9,
            "range": "± 1.96",
            "unit": "ms",
            "extra": "1024x820, 3000 iterations, 4 threads; min 102.73 ms, max 109.84 ms, 10 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "encode/png/full-res",
            "value": 40.33,
            "range": "± 0.74",
            "unit": "ms",
            "extra": "4096x3280, 5369 KiB; min 39.46 ms, max 42.66 ms, 25 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "downsample/lanczos3/full-res",
            "value": 35.63,
            "range": "± 9.13",
            "unit": "ms",
            "extra": "4096x3280 -> 2048x1640; min 34.95 ms, max 74.35 ms, 26 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "auto-iterations/mini-mandelbrot",
            "value": 28.85,
            "range": "± 1.27",
            "unit": "ms",
            "extra": "1024x820 view, chose 96000 iterations; min 25.51 ms, max 30.67 ms, 35 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "auto-iterations/deep-seahorse",
            "value": 74.69,
            "range": "± 1.23",
            "unit": "ms",
            "extra": "1024x820 view, chose 384000 iterations; min 72.09 ms, max 76.85 ms, 14 samples; AMD EPYC 9V45 96-Core Processor"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "marcostraverso2003@gmail.com",
            "name": "Marcos Traverso",
            "username": "mtraverso3"
          },
          "committer": {
            "email": "marcostraverso2003@gmail.com",
            "name": "Marcos Traverso",
            "username": "mtraverso3"
          },
          "distinct": true,
          "id": "f09439d39021a258cc826f57aad7ff49cf2171bd",
          "message": "Detect repeating orbits in deep CPU renders",
          "timestamp": "2026-09-29T22:07:29-05:00",
          "tree_id": "0f97e36ffe400f9be2f1ae4b43a9d9528f34708a",
          "url": "https://github.com/mtraverso3/mandelbrot/commit/f09439d39021a258cc826f57aad7ff49cf2171bd"
        },
        "date": 1790737794069,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "render/mandelbrot/normal",
            "value": 58.27,
            "range": "± 4.77",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 55.93 ms, max 76.84 ms, 17 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mandelbrot/flat",
            "value": 42.59,
            "range": "± 7.05",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 41.93 ms, max 58.78 ms, 21 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mini-mandelbrot/normal",
            "value": 771.71,
            "range": "± 2.32",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 767.44 ms, max 773.23 ms, 5 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mini-mandelbrot/flat",
            "value": 593.53,
            "range": "± 1.87",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 591.46 ms, max 596.82 ms, 5 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/spirals/normal",
            "value": 716.18,
            "range": "± 6.33",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 715.35 ms, max 731.97 ms, 5 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/quad-spiral/normal",
            "value": 491.84,
            "range": "± 19.69",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 491.68 ms, max 542.35 ms, 5 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mandelbrot/normal/1-thread",
            "value": 125.47,
            "range": "± 0.46",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 1 threads; min 125.08 ms, max 126.49 ms, 8 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mandelbrot/normal/full-res",
            "value": 701.26,
            "range": "± 0.12",
            "unit": "ms",
            "extra": "4096x3280, 1500 iterations, 4 threads; min 701.02 ms, max 701.27 ms, 3 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/deep-seahorse/normal",
            "value": 709.21,
            "range": "± 5.97",
            "unit": "ms",
            "extra": "320x256, 30000 iterations, 4 threads; min 704.78 ms, max 719.06 ms, 3 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/misiurewicz-1e100/normal",
            "value": 153.07,
            "range": "± 1.35",
            "unit": "ms",
            "extra": "1024x820, 3000 iterations, 4 threads; min 150.39 ms, max 154.95 ms, 7 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "encode/png/full-res",
            "value": 55.85,
            "range": "± 0.39",
            "unit": "ms",
            "extra": "4096x3280, 5369 KiB; min 55.70 ms, max 57.01 ms, 18 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "downsample/lanczos3/full-res",
            "value": 56.99,
            "range": "± 2.06",
            "unit": "ms",
            "extra": "4096x3280 -> 2048x1640; min 56.77 ms, max 65.92 ms, 18 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "auto-iterations/mini-mandelbrot",
            "value": 34.05,
            "range": "± 0.65",
            "unit": "ms",
            "extra": "1024x820 view, chose 96000 iterations; min 33.62 ms, max 36.43 ms, 30 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "auto-iterations/deep-seahorse",
            "value": 116.59,
            "range": "± 0.86",
            "unit": "ms",
            "extra": "1024x820 view, chose 384000 iterations; min 116.40 ms, max 118.99 ms, 9 samples; AMD EPYC 7763 64-Core Processor"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "noreply@anthropic.com",
            "name": "Claude",
            "username": "claude"
          },
          "committer": {
            "email": "marcostraverso2003@gmail.com",
            "name": "Marcos Traverso",
            "username": "mtraverso3"
          },
          "distinct": true,
          "id": "f406a1b73e6e6f5d3f0b1e43e1cd8ca733846e5c",
          "message": "Draw views with very high iteration limits, and test the viewer in a browser\n\nSkip tables past about 1.2M iterations outgrew WebGPU's default buffer\nlimits, which left the canvas blank without an error. Ask for the adapter's\nreal limits, upload only the levels the shader reads, and hand views that\nstill don't fit to the CPU.\n\nCo-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01X4NNUzLoYXTf8eStK4hBvV",
          "timestamp": "2026-12-24T22:51:50-08:00",
          "tree_id": "95c53c2e82fd873c14ee6e4eb6742f0f007be82a",
          "url": "https://github.com/mtraverso3/mandelbrot/commit/f406a1b73e6e6f5d3f0b1e43e1cd8ca733846e5c"
        },
        "date": 1798181728784,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "render/mandelbrot/normal",
            "value": 39.92,
            "range": "± 2.98",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 39.30 ms, max 51.71 ms, 25 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/mandelbrot/flat",
            "value": 26.7,
            "range": "± 0.62",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 26.29 ms, max 28.37 ms, 38 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/mini-mandelbrot/normal",
            "value": 625.53,
            "range": "± 17.62",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 617.79 ms, max 666.78 ms, 5 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/mini-mandelbrot/flat",
            "value": 391.6,
            "range": "± 1.25",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 391.29 ms, max 394.68 ms, 5 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/spirals/normal",
            "value": 592.43,
            "range": "± 7.6",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 579.27 ms, max 600.56 ms, 5 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/quad-spiral/normal",
            "value": 393.89,
            "range": "± 2.91",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 392.52 ms, max 400.18 ms, 5 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/mandelbrot/normal/1-thread",
            "value": 93.32,
            "range": "± 1.41",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 1 threads; min 92.22 ms, max 97.08 ms, 11 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/mandelbrot/normal/full-res",
            "value": 499.78,
            "range": "± 1.61",
            "unit": "ms",
            "extra": "4096x3280, 1500 iterations, 4 threads; min 497.41 ms, max 501.32 ms, 3 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/deep-seahorse/normal",
            "value": 328.02,
            "range": "± 2.15",
            "unit": "ms",
            "extra": "320x256, 30000 iterations, 4 threads; min 324.58 ms, max 329.75 ms, 3 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/misiurewicz-1e100/normal",
            "value": 84.61,
            "range": "± 0.73",
            "unit": "ms",
            "extra": "1024x820, 3000 iterations, 4 threads; min 83.36 ms, max 86.13 ms, 12 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "encode/png/full-res",
            "value": 40.71,
            "range": "± 0.69",
            "unit": "ms",
            "extra": "4096x3280, 5369 KiB; min 40.41 ms, max 43.48 ms, 25 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "downsample/lanczos3/full-res",
            "value": 68.19,
            "range": "± 12.47",
            "unit": "ms",
            "extra": "4096x3280 -> 2048x1640; min 66.30 ms, max 116.72 ms, 14 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "auto-iterations/mini-mandelbrot",
            "value": 21.43,
            "range": "± 0.93",
            "unit": "ms",
            "extra": "1024x820 view, chose 96000 iterations; min 19.47 ms, max 23.85 ms, 47 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "auto-iterations/deep-seahorse",
            "value": 54.53,
            "range": "± 1.06",
            "unit": "ms",
            "extra": "1024x820 view, chose 384000 iterations; min 52.54 ms, max 56.19 ms, 19 samples; AMD EPYC 9V45 96-Core Processor"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "noreply@anthropic.com",
            "name": "Claude",
            "username": "claude"
          },
          "committer": {
            "email": "marcostraverso2003@gmail.com",
            "name": "Marcos Traverso",
            "username": "mtraverso3"
          },
          "distinct": true,
          "id": "1fbdc656b5b79b9afc5bff3410e73c857ed077da",
          "message": "Set up each view once instead of in every worker\n\nChoosing color bands means probing a view's points, and deep views need a\nreference orbit; both were computed again by every CPU worker, and again\nafter choosing iterations.\n\n- One CPU worker now sets a view up, and the others take over its bands\n  and the points of its orbit.\n- Choosing iterations extends one orbit instead of restarting it at each\n  limit, and the render reuses the last orbit and probe.\n- The GPU viewer probes for bands on the GPU, sharing the probe and orbit\n  between choosing iterations, the preview, full render and refinement.\n\nBands now always come from the full render's points. The preview's could\nbe picked up instead before, so some sizes got slightly different colors\nthan a direct render.\n\nCo-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01X4NNUzLoYXTf8eStK4hBvV",
          "timestamp": "2026-12-25T00:38:00-08:00",
          "tree_id": "59886fdef5c341e9357f0bedf76f45f341b96a4e",
          "url": "https://github.com/mtraverso3/mandelbrot/commit/1fbdc656b5b79b9afc5bff3410e73c857ed077da"
        },
        "date": 1798188031524,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "render/mandelbrot/normal",
            "value": 51.34,
            "range": "± 4.95",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 50.58 ms, max 65.51 ms, 19 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/mandelbrot/flat",
            "value": 33.82,
            "range": "± 0.7",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 33.49 ms, max 35.58 ms, 30 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/mini-mandelbrot/normal",
            "value": 754.77,
            "range": "± 33.2",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 751.79 ms, max 838.00 ms, 5 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/mini-mandelbrot/flat",
            "value": 481.36,
            "range": "± 1.45",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 478.90 ms, max 482.66 ms, 5 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/spirals/normal",
            "value": 700.57,
            "range": "± 2.84",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 698.52 ms, max 706.24 ms, 5 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/quad-spiral/normal",
            "value": 481.07,
            "range": "± 4.53",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 477.19 ms, max 488.49 ms, 5 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/mandelbrot/normal/1-thread",
            "value": 120.61,
            "range": "± 0.18",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 1 threads; min 120.49 ms, max 121.11 ms, 9 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/mandelbrot/normal/full-res",
            "value": 647.26,
            "range": "± 2.73",
            "unit": "ms",
            "extra": "4096x3280, 1500 iterations, 4 threads; min 646.13 ms, max 652.40 ms, 3 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/deep-seahorse/normal",
            "value": 454.49,
            "range": "± 2.9",
            "unit": "ms",
            "extra": "320x256, 30000 iterations, 4 threads; min 452.30 ms, max 459.25 ms, 3 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/misiurewicz-1e100/normal",
            "value": 109.2,
            "range": "± 1.98",
            "unit": "ms",
            "extra": "1024x820, 3000 iterations, 4 threads; min 107.39 ms, max 114.11 ms, 10 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "encode/png/full-res",
            "value": 46.86,
            "range": "± 2.63",
            "unit": "ms",
            "extra": "4096x3280, 5369 KiB; min 46.39 ms, max 57.84 ms, 21 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "downsample/lanczos3/full-res",
            "value": 84.4,
            "range": "± 1.2",
            "unit": "ms",
            "extra": "4096x3280 -> 2048x1640; min 83.03 ms, max 87.36 ms, 12 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "auto-iterations/mini-mandelbrot",
            "value": 25.29,
            "range": "± 0.61",
            "unit": "ms",
            "extra": "1024x820 view, chose 96000 iterations; min 23.88 ms, max 26.28 ms, 40 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "auto-iterations/deep-seahorse",
            "value": 140.18,
            "range": "± 1.95",
            "unit": "ms",
            "extra": "1024x820 view, chose 384000 iterations; min 139.17 ms, max 144.98 ms, 8 samples; AMD EPYC 9V74 80-Core Processor"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "noreply@anthropic.com",
            "name": "Claude",
            "username": "claude"
          },
          "committer": {
            "email": "marcostraverso2003@gmail.com",
            "name": "Marcos Traverso",
            "username": "mtraverso3"
          },
          "distinct": true,
          "id": "463256999caed8a24a43b41c019d4a2e06214a86",
          "message": "Recolor the finished picture instead of rendering it again\n\nChanging the palette or shading in the web viewer used to iterate every\npixel again. Full renders now also return each pixel's smooth iteration\ncount and normal, packed into 8 bytes, and the main thread colors the\npicture again from those. Smoothing then reruns on top. Switching a flat\nrender to normal shading still renders, as flat renders do not track\nnormals.\n\nA GPU render that fails partway now starts over on the CPU with its row\ncount reset, rather than finishing early with rows missing.\n\nCo-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01X4NNUzLoYXTf8eStK4hBvV",
          "timestamp": "2026-12-25T00:43:37-08:00",
          "tree_id": "470c60e0f8beace2dac797a6cd7be2cbb6041933",
          "url": "https://github.com/mtraverso3/mandelbrot/commit/463256999caed8a24a43b41c019d4a2e06214a86"
        },
        "date": 1798188356577,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "render/mandelbrot/normal",
            "value": 42.27,
            "range": "± 3.71",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 41.16 ms, max 55.32 ms, 23 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/mandelbrot/flat",
            "value": 28.43,
            "range": "± 0.85",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 27.72 ms, max 31.17 ms, 35 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/mini-mandelbrot/normal",
            "value": 651.64,
            "range": "± 4.94",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 649.52 ms, max 663.11 ms, 5 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/mini-mandelbrot/flat",
            "value": 417.12,
            "range": "± 22.29",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 406.98 ms, max 469.34 ms, 5 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/spirals/normal",
            "value": 614.01,
            "range": "± 6.1",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 607.44 ms, max 622.82 ms, 5 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/quad-spiral/normal",
            "value": 416.47,
            "range": "± 0.66",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 415.64 ms, max 417.39 ms, 5 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/mandelbrot/normal/1-thread",
            "value": 96.03,
            "range": "± 0.71",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 1 threads; min 94.89 ms, max 97.20 ms, 11 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/mandelbrot/normal/full-res",
            "value": 518.18,
            "range": "± 7.28",
            "unit": "ms",
            "extra": "4096x3280, 1500 iterations, 4 threads; min 510.73 ms, max 528.49 ms, 3 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/deep-seahorse/normal",
            "value": 342.54,
            "range": "± 2.53",
            "unit": "ms",
            "extra": "320x256, 30000 iterations, 4 threads; min 337.60 ms, max 343.31 ms, 3 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/misiurewicz-1e100/normal",
            "value": 90.41,
            "range": "± 4.74",
            "unit": "ms",
            "extra": "1024x820, 3000 iterations, 4 threads; min 89.16 ms, max 104.34 ms, 11 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "encode/png/full-res",
            "value": 43.41,
            "range": "± 0.69",
            "unit": "ms",
            "extra": "4096x3280, 5369 KiB; min 42.70 ms, max 45.92 ms, 23 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "downsample/lanczos3/full-res",
            "value": 72,
            "range": "± 0.91",
            "unit": "ms",
            "extra": "4096x3280 -> 2048x1640; min 70.98 ms, max 74.62 ms, 14 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "auto-iterations/mini-mandelbrot",
            "value": 23.33,
            "range": "± 0.81",
            "unit": "ms",
            "extra": "1024x820 view, chose 96000 iterations; min 21.40 ms, max 24.93 ms, 44 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "auto-iterations/deep-seahorse",
            "value": 108.53,
            "range": "± 1.9",
            "unit": "ms",
            "extra": "1024x820 view, chose 384000 iterations; min 105.05 ms, max 111.64 ms, 10 samples; AMD EPYC 9V45 96-Core Processor"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "noreply@anthropic.com",
            "name": "Claude",
            "username": "claude"
          },
          "committer": {
            "email": "marcostraverso2003@gmail.com",
            "name": "Marcos Traverso",
            "username": "mtraverso3"
          },
          "distinct": true,
          "id": "b61137a593bd42d031a1ba3eb946913a21d94924",
          "message": "Update the URL at most twice a second while moving, and build with SIMD\n\nSafari throws once a page changes its URL more than 100 times in 30\nseconds, which a long scroll or auto zoom went past.\n\nCo-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01X4NNUzLoYXTf8eStK4hBvV",
          "timestamp": "2026-12-25T00:49:24-08:00",
          "tree_id": "cf7330d07f4226091d2c91f52b14457edb18da58",
          "url": "https://github.com/mtraverso3/mandelbrot/commit/b61137a593bd42d031a1ba3eb946913a21d94924"
        },
        "date": 1798188713729,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "render/mandelbrot/normal",
            "value": 51.4,
            "range": "± 3.69",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 50.90 ms, max 64.97 ms, 19 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/mandelbrot/flat",
            "value": 33.96,
            "range": "± 0.71",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 33.66 ms, max 35.84 ms, 30 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/mini-mandelbrot/normal",
            "value": 753.17,
            "range": "± 4.8",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 751.18 ms, max 763.81 ms, 5 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/mini-mandelbrot/flat",
            "value": 480.05,
            "range": "± 39.34",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 478.37 ms, max 578.60 ms, 5 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/spirals/normal",
            "value": 697.34,
            "range": "± 1.07",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 696.12 ms, max 699.29 ms, 5 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/quad-spiral/normal",
            "value": 477.65,
            "range": "± 1.44",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 476.17 ms, max 480.55 ms, 5 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/mandelbrot/normal/1-thread",
            "value": 120.56,
            "range": "± 0.45",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 1 threads; min 120.19 ms, max 121.77 ms, 9 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/mandelbrot/normal/full-res",
            "value": 648.54,
            "range": "± 6.74",
            "unit": "ms",
            "extra": "4096x3280, 1500 iterations, 4 threads; min 634.33 ms, max 648.74 ms, 3 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/deep-seahorse/normal",
            "value": 454.94,
            "range": "± 3.12",
            "unit": "ms",
            "extra": "320x256, 30000 iterations, 4 threads; min 451.71 ms, max 459.32 ms, 3 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/misiurewicz-1e100/normal",
            "value": 109.45,
            "range": "± 1.25",
            "unit": "ms",
            "extra": "1024x820, 3000 iterations, 4 threads; min 107.55 ms, max 111.41 ms, 10 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "encode/png/full-res",
            "value": 47.35,
            "range": "± 0.62",
            "unit": "ms",
            "extra": "4096x3280, 5369 KiB; min 47.25 ms, max 49.60 ms, 21 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "downsample/lanczos3/full-res",
            "value": 83.86,
            "range": "± 0.84",
            "unit": "ms",
            "extra": "4096x3280 -> 2048x1640; min 83.18 ms, max 86.36 ms, 12 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "auto-iterations/mini-mandelbrot",
            "value": 25.24,
            "range": "± 0.79",
            "unit": "ms",
            "extra": "1024x820 view, chose 96000 iterations; min 23.73 ms, max 27.00 ms, 40 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "auto-iterations/deep-seahorse",
            "value": 141.58,
            "range": "± 9.68",
            "unit": "ms",
            "extra": "1024x820 view, chose 384000 iterations; min 138.92 ms, max 166.75 ms, 7 samples; AMD EPYC 9V74 80-Core Processor"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "noreply@anthropic.com",
            "name": "Claude",
            "username": "claude"
          },
          "committer": {
            "email": "marcostraverso2003@gmail.com",
            "name": "Marcos Traverso",
            "username": "mtraverso3"
          },
          "distinct": true,
          "id": "f79113677e52369f56c6cf609d5b0a7d49af9b2b",
          "message": "Preload the viewer's modules, and name saved images after the view they show\n\nCo-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01X4NNUzLoYXTf8eStK4hBvV",
          "timestamp": "2026-12-25T00:54:59-08:00",
          "tree_id": "904c27e0c64f7446e7b1cc338dc32d04900c097e",
          "url": "https://github.com/mtraverso3/mandelbrot/commit/f79113677e52369f56c6cf609d5b0a7d49af9b2b"
        },
        "date": 1798189039417,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "render/mandelbrot/normal",
            "value": 59.92,
            "range": "± 5.24",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 59.28 ms, max 80.46 ms, 17 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mandelbrot/flat",
            "value": 41.79,
            "range": "± 0.55",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 41.65 ms, max 43.61 ms, 24 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mini-mandelbrot/normal",
            "value": 887.22,
            "range": "± 3.22",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 881.10 ms, max 890.27 ms, 5 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mini-mandelbrot/flat",
            "value": 655.08,
            "range": "± 96.35",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 597.61 ms, max 825.45 ms, 5 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/spirals/normal",
            "value": 819.86,
            "range": "± 7.73",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 818.71 ms, max 839.00 ms, 5 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/quad-spiral/normal",
            "value": 579.07,
            "range": "± 7.42",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 562.95 ms, max 585.09 ms, 5 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mandelbrot/normal/1-thread",
            "value": 144.62,
            "range": "± 0.25",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 1 threads; min 144.56 ms, max 145.23 ms, 7 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mandelbrot/normal/full-res",
            "value": 749.26,
            "range": "± 5.64",
            "unit": "ms",
            "extra": "4096x3280, 1500 iterations, 4 threads; min 745.74 ms, max 759.08 ms, 3 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/deep-seahorse/normal",
            "value": 606.39,
            "range": "± 3.96",
            "unit": "ms",
            "extra": "320x256, 30000 iterations, 4 threads; min 598.80 ms, max 607.83 ms, 3 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/misiurewicz-1e100/normal",
            "value": 130.65,
            "range": "± 0.78",
            "unit": "ms",
            "extra": "1024x820, 3000 iterations, 4 threads; min 129.31 ms, max 131.74 ms, 8 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "encode/png/full-res",
            "value": 54.91,
            "range": "± 0.85",
            "unit": "ms",
            "extra": "4096x3280, 5369 KiB; min 54.80 ms, max 57.63 ms, 19 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "downsample/lanczos3/full-res",
            "value": 103.06,
            "range": "± 2",
            "unit": "ms",
            "extra": "4096x3280 -> 2048x1640; min 100.59 ms, max 107.98 ms, 10 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "auto-iterations/mini-mandelbrot",
            "value": 22.71,
            "range": "± 0.66",
            "unit": "ms",
            "extra": "1024x820 view, chose 96000 iterations; min 22.41 ms, max 25.68 ms, 44 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "auto-iterations/deep-seahorse",
            "value": 179.78,
            "range": "± 1.36",
            "unit": "ms",
            "extra": "1024x820 view, chose 384000 iterations; min 178.66 ms, max 182.69 ms, 6 samples; AMD EPYC 7763 64-Core Processor"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "noreply@anthropic.com",
            "name": "Claude",
            "username": "claude"
          },
          "committer": {
            "email": "marcostraverso2003@gmail.com",
            "name": "Marcos Traverso",
            "username": "mtraverso3"
          },
          "distinct": true,
          "id": "c8ad9305bd2fc3e86b6a2c04f4f4416b6622564c",
          "message": "Reuse the reference orbit for nearby views\n\nCo-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01X4NNUwwbEdyPd38tNDk2YH",
          "timestamp": "2026-12-25T00:59:25-08:00",
          "tree_id": "4e13804ddaad0fbbfb831825b3ba6af1be0daca4",
          "url": "https://github.com/mtraverso3/mandelbrot/commit/c8ad9305bd2fc3e86b6a2c04f4f4416b6622564c"
        },
        "date": 1798189338964,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "render/mandelbrot/normal",
            "value": 60.35,
            "range": "± 2.82",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 59.39 ms, max 68.14 ms, 17 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mandelbrot/flat",
            "value": 41.86,
            "range": "± 5.34",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 41.63 ms, max 68.68 ms, 24 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mini-mandelbrot/normal",
            "value": 880.47,
            "range": "± 24.86",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 880.32 ms, max 943.51 ms, 5 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mini-mandelbrot/flat",
            "value": 601.55,
            "range": "± 2",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 599.25 ms, max 605.22 ms, 5 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/spirals/normal",
            "value": 819.84,
            "range": "± 12.05",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 819.40 ms, max 849.99 ms, 5 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/quad-spiral/normal",
            "value": 566.22,
            "range": "± 6.57",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 561.26 ms, max 579.83 ms, 5 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mandelbrot/normal/1-thread",
            "value": 145.4,
            "range": "± 0.37",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 1 threads; min 145.23 ms, max 146.35 ms, 7 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mandelbrot/normal/full-res",
            "value": 757.56,
            "range": "± 5.33",
            "unit": "ms",
            "extra": "4096x3280, 1500 iterations, 4 threads; min 748.62 ms, max 761.32 ms, 3 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/deep-seahorse/normal",
            "value": 596.08,
            "range": "± 3.44",
            "unit": "ms",
            "extra": "320x256, 30000 iterations, 4 threads; min 592.19 ms, max 600.60 ms, 3 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/misiurewicz-1e100/normal",
            "value": 130.6,
            "range": "± 1.78",
            "unit": "ms",
            "extra": "1024x820, 3000 iterations, 4 threads; min 128.77 ms, max 134.98 ms, 8 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "encode/png/full-res",
            "value": 54.96,
            "range": "± 1.09",
            "unit": "ms",
            "extra": "4096x3280, 5369 KiB; min 54.85 ms, max 58.74 ms, 19 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "downsample/lanczos3/full-res",
            "value": 102.08,
            "range": "± 1.69",
            "unit": "ms",
            "extra": "4096x3280 -> 2048x1640; min 101.22 ms, max 106.80 ms, 10 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "auto-iterations/mini-mandelbrot",
            "value": 22.91,
            "range": "± 0.4",
            "unit": "ms",
            "extra": "1024x820 view, chose 96000 iterations; min 22.42 ms, max 24.41 ms, 44 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "auto-iterations/deep-seahorse",
            "value": 181.46,
            "range": "± 1.77",
            "unit": "ms",
            "extra": "1024x820 view, chose 384000 iterations; min 180.24 ms, max 185.52 ms, 6 samples; AMD EPYC 7763 64-Core Processor"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "noreply@anthropic.com",
            "name": "Claude",
            "username": "claude"
          },
          "committer": {
            "email": "marcostraverso2003@gmail.com",
            "name": "Marcos Traverso",
            "username": "mtraverso3"
          },
          "distinct": true,
          "id": "76644ff437ac2d969780f608f6ec02924bb25be8",
          "message": "Pan by dragging, and draw the zoom box with Shift\n\nCo-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01X4NNUwwbEdyPd38tNDk2YH",
          "timestamp": "2026-12-25T01:06:05-08:00",
          "tree_id": "1827614f8a317ee3143e419e1764e540c11516de",
          "url": "https://github.com/mtraverso3/mandelbrot/commit/76644ff437ac2d969780f608f6ec02924bb25be8"
        },
        "date": 1798189739719,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "render/mandelbrot/normal",
            "value": 64.11,
            "range": "± 10.32",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 59.70 ms, max 92.89 ms, 15 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mandelbrot/flat",
            "value": 41.84,
            "range": "± 0.77",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 41.58 ms, max 44.00 ms, 24 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mini-mandelbrot/normal",
            "value": 882.71,
            "range": "± 4.09",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 881.37 ms, max 892.01 ms, 5 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mini-mandelbrot/flat",
            "value": 599.41,
            "range": "± 1.18",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 597.47 ms, max 601.11 ms, 5 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/spirals/normal",
            "value": 820.58,
            "range": "± 2.99",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 818.90 ms, max 826.73 ms, 5 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/quad-spiral/normal",
            "value": 578.98,
            "range": "± 1.58",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 576.56 ms, max 580.91 ms, 5 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mandelbrot/normal/1-thread",
            "value": 144.86,
            "range": "± 3.83",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 1 threads; min 144.67 ms, max 155.89 ms, 7 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mandelbrot/normal/full-res",
            "value": 756.09,
            "range": "± 5.3",
            "unit": "ms",
            "extra": "4096x3280, 1500 iterations, 4 threads; min 745.96 ms, max 758.05 ms, 3 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/deep-seahorse/normal",
            "value": 607.32,
            "range": "± 6.78",
            "unit": "ms",
            "extra": "320x256, 30000 iterations, 4 threads; min 593.71 ms, max 608.77 ms, 3 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/misiurewicz-1e100/normal",
            "value": 130.39,
            "range": "± 2.18",
            "unit": "ms",
            "extra": "1024x820, 3000 iterations, 4 threads; min 128.69 ms, max 135.61 ms, 8 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "encode/png/full-res",
            "value": 54.92,
            "range": "± 0.7",
            "unit": "ms",
            "extra": "4096x3280, 5369 KiB; min 54.74 ms, max 57.53 ms, 19 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "downsample/lanczos3/full-res",
            "value": 102.94,
            "range": "± 0.77",
            "unit": "ms",
            "extra": "4096x3280 -> 2048x1640; min 101.96 ms, max 104.87 ms, 10 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "auto-iterations/mini-mandelbrot",
            "value": 22.75,
            "range": "± 0.46",
            "unit": "ms",
            "extra": "1024x820 view, chose 96000 iterations; min 22.48 ms, max 25.06 ms, 44 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "auto-iterations/deep-seahorse",
            "value": 178.93,
            "range": "± 1.24",
            "unit": "ms",
            "extra": "1024x820 view, chose 384000 iterations; min 178.18 ms, max 181.59 ms, 6 samples; AMD EPYC 7763 64-Core Processor"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "noreply@anthropic.com",
            "name": "Claude",
            "username": "claude"
          },
          "committer": {
            "email": "marcostraverso2003@gmail.com",
            "name": "Marcos Traverso",
            "username": "mtraverso3"
          },
          "distinct": true,
          "id": "9c68905e549b15743bd4fd62ca76c689514cca4a",
          "message": "Render only the uncovered parts when panning\n\nCo-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01X4NNUwwbEdyPd38tNDk2YH",
          "timestamp": "2026-12-25T01:20:29-08:00",
          "tree_id": "33ac1397ee9d7144ef5edc198bf920b582f8f0eb",
          "url": "https://github.com/mtraverso3/mandelbrot/commit/9c68905e549b15743bd4fd62ca76c689514cca4a"
        },
        "date": 1798190579004,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "render/mandelbrot/normal",
            "value": 38.94,
            "range": "± 3.21",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 38.54 ms, max 52.15 ms, 25 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/mandelbrot/flat",
            "value": 26.71,
            "range": "± 3.64",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 26.19 ms, max 37.33 ms, 35 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/mini-mandelbrot/normal",
            "value": 605.13,
            "range": "± 3.71",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 603.75 ms, max 612.91 ms, 5 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/mini-mandelbrot/flat",
            "value": 379.6,
            "range": "± 6.34",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 370.13 ms, max 384.78 ms, 5 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/spirals/normal",
            "value": 574.52,
            "range": "± 7",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 563.59 ms, max 582.52 ms, 5 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/quad-spiral/normal",
            "value": 394.24,
            "range": "± 5.65",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 387.66 ms, max 404.27 ms, 5 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/mandelbrot/normal/1-thread",
            "value": 91.89,
            "range": "± 0.86",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 1 threads; min 90.17 ms, max 93.07 ms, 11 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/mandelbrot/normal/full-res",
            "value": 488.99,
            "range": "± 8.26",
            "unit": "ms",
            "extra": "4096x3280, 1500 iterations, 4 threads; min 487.37 ms, max 505.65 ms, 3 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/deep-seahorse/normal",
            "value": 325.05,
            "range": "± 0.25",
            "unit": "ms",
            "extra": "320x256, 30000 iterations, 4 threads; min 324.79 ms, max 325.40 ms, 3 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/misiurewicz-1e100/normal",
            "value": 84.02,
            "range": "± 2.03",
            "unit": "ms",
            "extra": "1024x820, 3000 iterations, 4 threads; min 82.34 ms, max 89.34 ms, 12 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "encode/png/full-res",
            "value": 39.87,
            "range": "± 0.67",
            "unit": "ms",
            "extra": "4096x3280, 5369 KiB; min 39.49 ms, max 41.73 ms, 25 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "downsample/lanczos3/full-res",
            "value": 66.69,
            "range": "± 1.29",
            "unit": "ms",
            "extra": "4096x3280 -> 2048x1640; min 65.46 ms, max 70.84 ms, 15 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "auto-iterations/mini-mandelbrot",
            "value": 21.25,
            "range": "± 0.77",
            "unit": "ms",
            "extra": "1024x820 view, chose 96000 iterations; min 19.35 ms, max 22.89 ms, 48 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "auto-iterations/deep-seahorse",
            "value": 99.18,
            "range": "± 1.82",
            "unit": "ms",
            "extra": "1024x820 view, chose 384000 iterations; min 96.40 ms, max 103.29 ms, 11 samples; AMD EPYC 9V45 96-Core Processor"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "noreply@anthropic.com",
            "name": "Claude",
            "username": "claude"
          },
          "committer": {
            "email": "marcostraverso2003@gmail.com",
            "name": "Marcos Traverso",
            "username": "mtraverso3"
          },
          "distinct": true,
          "id": "1bc081533024ae0ed91374ed06ae8eed1aa37642",
          "message": "Share one GPU device between the GPU tests\n\nThe Vulkan loader crashes when one thread opens or closes a device while\nanother uses its own, which the tests did in parallel. Each test still gets\nits own renderer, so none sees buffers another one kept.\n\nCo-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01X4NNUzLoYXTf8eStK4hBvV",
          "timestamp": "2026-12-25T01:31:11-08:00",
          "tree_id": "6ae4837505c4f5818217346e2aa8cdb89da2d6b3",
          "url": "https://github.com/mtraverso3/mandelbrot/commit/1bc081533024ae0ed91374ed06ae8eed1aa37642"
        },
        "date": 1798191223857,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "render/mandelbrot/normal",
            "value": 42.63,
            "range": "± 3.29",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 40.70 ms, max 53.59 ms, 23 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/mandelbrot/flat",
            "value": 29.22,
            "range": "± 0.67",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 28.11 ms, max 31.04 ms, 35 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/mini-mandelbrot/normal",
            "value": 660.91,
            "range": "± 12.67",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 650.62 ms, max 686.26 ms, 5 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/mini-mandelbrot/flat",
            "value": 412.34,
            "range": "± 2.04",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 408.63 ms, max 413.75 ms, 5 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/spirals/normal",
            "value": 608.85,
            "range": "± 6.74",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 598.83 ms, max 619.63 ms, 5 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/quad-spiral/normal",
            "value": 413.17,
            "range": "± 3.98",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 407.66 ms, max 419.80 ms, 5 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/mandelbrot/normal/1-thread",
            "value": 97.25,
            "range": "± 0.82",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 1 threads; min 94.79 ms, max 97.88 ms, 11 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/mandelbrot/normal/full-res",
            "value": 524.54,
            "range": "± 4.89",
            "unit": "ms",
            "extra": "4096x3280, 1500 iterations, 4 threads; min 519.32 ms, max 531.27 ms, 3 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/deep-seahorse/normal",
            "value": 341.76,
            "range": "± 0.65",
            "unit": "ms",
            "extra": "320x256, 30000 iterations, 4 threads; min 341.67 ms, max 343.10 ms, 3 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/misiurewicz-1e100/normal",
            "value": 89.88,
            "range": "± 0.95",
            "unit": "ms",
            "extra": "1024x820, 3000 iterations, 4 threads; min 88.28 ms, max 91.26 ms, 12 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "encode/png/full-res",
            "value": 42.66,
            "range": "± 0.72",
            "unit": "ms",
            "extra": "4096x3280, 5369 KiB; min 41.47 ms, max 44.44 ms, 24 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "downsample/lanczos3/full-res",
            "value": 70.58,
            "range": "± 2.24",
            "unit": "ms",
            "extra": "4096x3280 -> 2048x1640; min 68.25 ms, max 76.31 ms, 15 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "auto-iterations/mini-mandelbrot",
            "value": 22.67,
            "range": "± 0.79",
            "unit": "ms",
            "extra": "1024x820 view, chose 96000 iterations; min 20.61 ms, max 24.06 ms, 45 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "auto-iterations/deep-seahorse",
            "value": 104.2,
            "range": "± 1.75",
            "unit": "ms",
            "extra": "1024x820 view, chose 384000 iterations; min 101.52 ms, max 107.17 ms, 10 samples; AMD EPYC 9V45 96-Core Processor"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "noreply@anthropic.com",
            "name": "Claude",
            "username": "claude"
          },
          "committer": {
            "email": "marcostraverso2003@gmail.com",
            "name": "Marcos Traverso",
            "username": "mtraverso3"
          },
          "distinct": true,
          "id": "c652cde14afc24291c5e5dfd62b8106c886e9a1a",
          "message": "Draw frames on the move straight from the GPU\n\nPreviews and keyframes need nothing but their picture, so the GPU now\ndraws them to a canvas in its worker and passes them on as bitmaps,\nrather than reading every pixel back and uploading it again. Full\nrenders still come back, as recoloring and panning need their escapes.\n\nSome setups lose the device over drawing to a canvas, so the worker\nfirst tries it on a device of its own and reads frames back otherwise.\n\nCo-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01X4NNUwwbEdyPd38tNDk2YH",
          "timestamp": "2026-12-25T01:38:34-08:00",
          "tree_id": "b6989868810c929e1406a30ee1421b6d2697c88d",
          "url": "https://github.com/mtraverso3/mandelbrot/commit/c652cde14afc24291c5e5dfd62b8106c886e9a1a"
        },
        "date": 1798191688082,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "render/mandelbrot/normal",
            "value": 63.06,
            "range": "± 6.54",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 59.41 ms, max 80.96 ms, 16 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mandelbrot/flat",
            "value": 41.83,
            "range": "± 0.84",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 41.63 ms, max 44.24 ms, 24 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mini-mandelbrot/normal",
            "value": 882.16,
            "range": "± 1.1",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 881.20 ms, max 884.29 ms, 5 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mini-mandelbrot/flat",
            "value": 600.79,
            "range": "± 33.02",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 598.21 ms, max 684.40 ms, 5 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/spirals/normal",
            "value": 819.16,
            "range": "± 8.05",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 818.16 ms, max 839.11 ms, 5 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/quad-spiral/normal",
            "value": 564.65,
            "range": "± 72.15",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 561.60 ms, max 710.42 ms, 5 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mandelbrot/normal/1-thread",
            "value": 144.81,
            "range": "± 2.11",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 1 threads; min 144.72 ms, max 150.87 ms, 7 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mandelbrot/normal/full-res",
            "value": 758.42,
            "range": "± 7.02",
            "unit": "ms",
            "extra": "4096x3280, 1500 iterations, 4 threads; min 744.31 ms, max 759.89 ms, 3 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/deep-seahorse/normal",
            "value": 602.58,
            "range": "± 0.39",
            "unit": "ms",
            "extra": "320x256, 30000 iterations, 4 threads; min 601.80 ms, max 602.66 ms, 3 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/misiurewicz-1e100/normal",
            "value": 130.1,
            "range": "± 0.81",
            "unit": "ms",
            "extra": "1024x820, 3000 iterations, 4 threads; min 128.36 ms, max 130.49 ms, 8 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "encode/png/full-res",
            "value": 55,
            "range": "± 0.72",
            "unit": "ms",
            "extra": "4096x3280, 5369 KiB; min 54.86 ms, max 57.60 ms, 19 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "downsample/lanczos3/full-res",
            "value": 103.28,
            "range": "± 1.54",
            "unit": "ms",
            "extra": "4096x3280 -> 2048x1640; min 101.62 ms, max 106.76 ms, 10 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "auto-iterations/mini-mandelbrot",
            "value": 22.71,
            "range": "± 0.34",
            "unit": "ms",
            "extra": "1024x820 view, chose 96000 iterations; min 22.45 ms, max 24.54 ms, 44 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "auto-iterations/deep-seahorse",
            "value": 181.73,
            "range": "± 1.42",
            "unit": "ms",
            "extra": "1024x820 view, chose 384000 iterations; min 179.04 ms, max 183.26 ms, 6 samples; AMD EPYC 7763 64-Core Processor"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "noreply@anthropic.com",
            "name": "Claude",
            "username": "claude"
          },
          "committer": {
            "email": "marcostraverso2003@gmail.com",
            "name": "Marcos Traverso",
            "username": "mtraverso3"
          },
          "distinct": true,
          "id": "029eba6d865032440eb64389366676a3fc590312",
          "message": "Draw in custom gradients, light, interior color and density\n\nA palette was one of five fixed lists. It is now data: up to 16 stops,\nwritten as text that the command line and links both take. The light's\ndirection and strength, the interior's color and how densely the colors\nfollow each other can be chosen too. Links also carry the color bands, so\nthat they show exactly the shared picture.\n\nCo-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01X4NNUy17qZBKxVnaT6Syg6",
          "timestamp": "2026-12-25T01:45:11-08:00",
          "tree_id": "ca1c84e5d8bfc424421468148c36d8c014ada7d8",
          "url": "https://github.com/mtraverso3/mandelbrot/commit/029eba6d865032440eb64389366676a3fc590312"
        },
        "date": 1798192064395,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "render/mandelbrot/normal",
            "value": 51.87,
            "range": "± 2.52",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 51.28 ms, max 62.19 ms, 19 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/mandelbrot/flat",
            "value": 34.33,
            "range": "± 0.7",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 34.19 ms, max 37.20 ms, 29 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/mini-mandelbrot/normal",
            "value": 753,
            "range": "± 1.94",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 752.11 ms, max 757.52 ms, 5 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/mini-mandelbrot/flat",
            "value": 486.28,
            "range": "± 34.88",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 483.76 ms, max 572.90 ms, 5 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/spirals/normal",
            "value": 701.48,
            "range": "± 1.4",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 699.16 ms, max 703.19 ms, 5 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/quad-spiral/normal",
            "value": 478.7,
            "range": "± 5.16",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 475.23 ms, max 489.49 ms, 5 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/mandelbrot/normal/1-thread",
            "value": 123.1,
            "range": "± 0.86",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 1 threads; min 123.02 ms, max 125.83 ms, 9 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/mandelbrot/normal/full-res",
            "value": 656.64,
            "range": "± 6.43",
            "unit": "ms",
            "extra": "4096x3280, 1500 iterations, 4 threads; min 643.76 ms, max 658.04 ms, 3 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/deep-seahorse/normal",
            "value": 460.98,
            "range": "± 5.43",
            "unit": "ms",
            "extra": "320x256, 30000 iterations, 4 threads; min 451.16 ms, max 463.83 ms, 3 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/misiurewicz-1e100/normal",
            "value": 109.57,
            "range": "± 0.57",
            "unit": "ms",
            "extra": "1024x820, 3000 iterations, 4 threads; min 107.85 ms, max 110.21 ms, 10 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "encode/png/full-res",
            "value": 46.38,
            "range": "± 0.71",
            "unit": "ms",
            "extra": "4096x3280, 5369 KiB; min 46.24 ms, max 48.95 ms, 22 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "downsample/lanczos3/full-res",
            "value": 83.72,
            "range": "± 1.18",
            "unit": "ms",
            "extra": "4096x3280 -> 2048x1640; min 81.54 ms, max 85.86 ms, 12 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "auto-iterations/mini-mandelbrot",
            "value": 25.22,
            "range": "± 0.88",
            "unit": "ms",
            "extra": "1024x820 view, chose 96000 iterations; min 23.00 ms, max 27.51 ms, 40 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "auto-iterations/deep-seahorse",
            "value": 139.8,
            "range": "± 3.05",
            "unit": "ms",
            "extra": "1024x820 view, chose 384000 iterations; min 137.23 ms, max 147.25 ms, 8 samples; AMD EPYC 9V74 80-Core Processor"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "noreply@anthropic.com",
            "name": "Claude",
            "username": "claude"
          },
          "committer": {
            "email": "marcostraverso2003@gmail.com",
            "name": "Marcos Traverso",
            "username": "mtraverso3"
          },
          "distinct": true,
          "id": "658d5be3a3356e30f91065ee6d59e0d3688a424b",
          "message": "Add a color editor, live recoloring and color cycling\n\nA Colors section in the panel edits the palette on a gradient bar, and\nsets density, shift, light and the interior's color. While a control\nmoves or the colors cycle, WebGL colors the kept escapes again on every\nscreen refresh; edges are smoothed once they stop. Palettes can have up\nto 32 colors, so that the built-in ones have room for more.\n\nCo-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01X4NNUy17qZBKxVnaT6Syg6",
          "timestamp": "2026-12-25T01:49:13-08:00",
          "tree_id": "2b55fc0ad319a24bfb1a00326a3e0fb778bdb788",
          "url": "https://github.com/mtraverso3/mandelbrot/commit/658d5be3a3356e30f91065ee6d59e0d3688a424b"
        },
        "date": 1798192290717,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "render/mandelbrot/normal",
            "value": 38.69,
            "range": "± 2.12",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 37.36 ms, max 47.01 ms, 26 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/mandelbrot/flat",
            "value": 24.97,
            "range": "± 0.57",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 24.76 ms, max 27.46 ms, 40 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/mini-mandelbrot/normal",
            "value": 584.17,
            "range": "± 14.15",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 580.96 ms, max 612.32 ms, 5 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/mini-mandelbrot/flat",
            "value": 364.85,
            "range": "± 2.08",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 363.82 ms, max 369.24 ms, 5 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/spirals/normal",
            "value": 541.01,
            "range": "± 8.72",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 538.92 ms, max 557.97 ms, 5 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/quad-spiral/normal",
            "value": 370.43,
            "range": "± 1.71",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 367.83 ms, max 371.95 ms, 5 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/mandelbrot/normal/1-thread",
            "value": 88.6,
            "range": "± 0.12",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 1 threads; min 88.48 ms, max 88.85 ms, 12 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/mandelbrot/normal/full-res",
            "value": 460.44,
            "range": "± 0.8",
            "unit": "ms",
            "extra": "4096x3280, 1500 iterations, 4 threads; min 460.28 ms, max 462.04 ms, 3 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/deep-seahorse/normal",
            "value": 310.29,
            "range": "± 0.81",
            "unit": "ms",
            "extra": "320x256, 30000 iterations, 4 threads; min 309.91 ms, max 311.78 ms, 3 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/misiurewicz-1e100/normal",
            "value": 80.87,
            "range": "± 1.23",
            "unit": "ms",
            "extra": "1024x820, 3000 iterations, 4 threads; min 79.15 ms, max 84.07 ms, 13 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "encode/png/full-res",
            "value": 38.23,
            "range": "± 0.49",
            "unit": "ms",
            "extra": "4096x3280, 5369 KiB; min 38.11 ms, max 40.04 ms, 27 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "downsample/lanczos3/full-res",
            "value": 63.44,
            "range": "± 0.86",
            "unit": "ms",
            "extra": "4096x3280 -> 2048x1640; min 62.14 ms, max 65.35 ms, 16 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "auto-iterations/mini-mandelbrot",
            "value": 20.44,
            "range": "± 0.68",
            "unit": "ms",
            "extra": "1024x820 view, chose 96000 iterations; min 18.77 ms, max 21.64 ms, 50 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "auto-iterations/deep-seahorse",
            "value": 96.59,
            "range": "± 1.5",
            "unit": "ms",
            "extra": "1024x820 view, chose 384000 iterations; min 93.57 ms, max 97.86 ms, 11 samples; AMD EPYC 9V45 96-Core Processor"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "noreply@anthropic.com",
            "name": "Claude",
            "username": "claude"
          },
          "committer": {
            "email": "marcostraverso2003@gmail.com",
            "name": "Marcos Traverso",
            "username": "mtraverso3"
          },
          "distinct": true,
          "id": "2b1b71d305de48c5f644e65ba617fe6f04ef8e83",
          "message": "Fade points near the set into an outline\n\nFilaments thinner than a pixel show as grain. The estimated distance to\nthe set tells which points those are, so they can fade into one color\ninstead and show as smooth lines. The reach is relative to the image's\nwidth, so previews, exports and shared links look alike.\n\nPacked escapes now hold the distance too, in bits that the count's\nfraction and the normal's direction did not need, so outlines recolor\nwithout iterating again.\n\nCo-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01X4NNUy17qZBKxVnaT6Syg6",
          "timestamp": "2026-12-25T01:59:26-08:00",
          "tree_id": "f286cb538c9bca61ee744c18fc53c51e919ba81b",
          "url": "https://github.com/mtraverso3/mandelbrot/commit/2b1b71d305de48c5f644e65ba617fe6f04ef8e83"
        },
        "date": 1798192915074,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "render/mandelbrot/normal",
            "value": 72.8,
            "range": "± 4.24",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 69.89 ms, max 85.04 ms, 14 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/mandelbrot/flat",
            "value": 44.05,
            "range": "± 0.94",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 43.15 ms, max 46.64 ms, 23 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/mini-mandelbrot/normal",
            "value": 958.85,
            "range": "± 31.72",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 948.27 ms, max 1023.00 ms, 5 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/mini-mandelbrot/flat",
            "value": 602.38,
            "range": "± 2.33",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 596.62 ms, max 602.61 ms, 5 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/spirals/normal",
            "value": 888.42,
            "range": "± 2.82",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 883.31 ms, max 891.84 ms, 5 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/quad-spiral/normal",
            "value": 624.58,
            "range": "± 9.12",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 605.21 ms, max 631.22 ms, 5 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/mandelbrot/normal/1-thread",
            "value": 178.62,
            "range": "± 0.3",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 1 threads; min 178.21 ms, max 179.21 ms, 6 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/mandelbrot/normal/full-res",
            "value": 897.63,
            "range": "± 4.24",
            "unit": "ms",
            "extra": "4096x3280, 1500 iterations, 4 threads; min 889.74 ms, max 899.53 ms, 3 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/deep-seahorse/normal",
            "value": 576.67,
            "range": "± 1.19",
            "unit": "ms",
            "extra": "320x256, 30000 iterations, 4 threads; min 574.47 ms, max 577.21 ms, 3 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/misiurewicz-1e100/normal",
            "value": 142.06,
            "range": "± 1.21",
            "unit": "ms",
            "extra": "1024x820, 3000 iterations, 4 threads; min 139.90 ms, max 144.03 ms, 8 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "encode/png/full-res",
            "value": 58.36,
            "range": "± 0.96",
            "unit": "ms",
            "extra": "4096x3280, 5369 KiB; min 58.25 ms, max 62.12 ms, 18 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "downsample/lanczos3/full-res",
            "value": 106.51,
            "range": "± 0.95",
            "unit": "ms",
            "extra": "4096x3280 -> 2048x1640; min 104.84 ms, max 108.08 ms, 10 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "auto-iterations/mini-mandelbrot",
            "value": 30.51,
            "range": "± 1.22",
            "unit": "ms",
            "extra": "1024x820 view, chose 96000 iterations; min 27.58 ms, max 32.98 ms, 33 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "auto-iterations/deep-seahorse",
            "value": 179.7,
            "range": "± 1.94",
            "unit": "ms",
            "extra": "1024x820 view, chose 384000 iterations; min 178.81 ms, max 183.92 ms, 6 samples; AMD EPYC 9V74 80-Core Processor"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "noreply@anthropic.com",
            "name": "Claude",
            "username": "claude"
          },
          "committer": {
            "email": "marcostraverso2003@gmail.com",
            "name": "Marcos Traverso",
            "username": "mtraverso3"
          },
          "distinct": true,
          "id": "1a9aa1fdb8fcceeafe02028046af0504c6d613c9",
          "message": "Find the nearest minibrot and fly to it\n\nCo-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01X4NNUwG5hfYYmPSkppksDW",
          "timestamp": "2026-12-25T02:01:20-08:00",
          "tree_id": "bbcdcaf56763fd140af4dca40fa6db4e5f6c3a5d",
          "url": "https://github.com/mtraverso3/mandelbrot/commit/1a9aa1fdb8fcceeafe02028046af0504c6d613c9"
        },
        "date": 1798193072273,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "render/mandelbrot/normal",
            "value": 63.91,
            "range": "± 3.54",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 63.07 ms, max 78.26 ms, 16 samples; INTEL(R) XEON(R) PLATINUM 8573C"
          },
          {
            "name": "render/mandelbrot/flat",
            "value": 36.53,
            "range": "± 2.77",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 36.24 ms, max 50.38 ms, 27 samples; INTEL(R) XEON(R) PLATINUM 8573C"
          },
          {
            "name": "render/mini-mandelbrot/normal",
            "value": 839.25,
            "range": "± 27.41",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 832.08 ms, max 901.61 ms, 5 samples; INTEL(R) XEON(R) PLATINUM 8573C"
          },
          {
            "name": "render/mini-mandelbrot/flat",
            "value": 511.42,
            "range": "± 23.49",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 509.54 ms, max 569.71 ms, 5 samples; INTEL(R) XEON(R) PLATINUM 8573C"
          },
          {
            "name": "render/spirals/normal",
            "value": 779.85,
            "range": "± 1.08",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 778.23 ms, max 781.30 ms, 5 samples; INTEL(R) XEON(R) PLATINUM 8573C"
          },
          {
            "name": "render/quad-spiral/normal",
            "value": 539.12,
            "range": "± 9.68",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 531.80 ms, max 553.99 ms, 5 samples; INTEL(R) XEON(R) PLATINUM 8573C"
          },
          {
            "name": "render/mandelbrot/normal/1-thread",
            "value": 155.74,
            "range": "± 0.4",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 1 threads; min 155.19 ms, max 156.18 ms, 7 samples; INTEL(R) XEON(R) PLATINUM 8573C"
          },
          {
            "name": "render/mandelbrot/normal/full-res",
            "value": 805.07,
            "range": "± 3.1",
            "unit": "ms",
            "extra": "4096x3280, 1500 iterations, 4 threads; min 798.66 ms, max 805.38 ms, 3 samples; INTEL(R) XEON(R) PLATINUM 8573C"
          },
          {
            "name": "render/deep-seahorse/normal",
            "value": 600.8,
            "range": "± 7.07",
            "unit": "ms",
            "extra": "320x256, 30000 iterations, 4 threads; min 588.53 ms, max 605.25 ms, 3 samples; INTEL(R) XEON(R) PLATINUM 8573C"
          },
          {
            "name": "render/misiurewicz-1e100/normal",
            "value": 136.76,
            "range": "± 1.08",
            "unit": "ms",
            "extra": "1024x820, 3000 iterations, 4 threads; min 135.72 ms, max 139.38 ms, 8 samples; INTEL(R) XEON(R) PLATINUM 8573C"
          },
          {
            "name": "encode/png/full-res",
            "value": 62.31,
            "range": "± 0.94",
            "unit": "ms",
            "extra": "4096x3280, 5369 KiB; min 61.51 ms, max 65.30 ms, 16 samples; INTEL(R) XEON(R) PLATINUM 8573C"
          },
          {
            "name": "downsample/lanczos3/full-res",
            "value": 95.85,
            "range": "± 0.77",
            "unit": "ms",
            "extra": "4096x3280 -> 2048x1640; min 95.09 ms, max 97.89 ms, 11 samples; INTEL(R) XEON(R) PLATINUM 8573C"
          },
          {
            "name": "auto-iterations/mini-mandelbrot",
            "value": 27.53,
            "range": "± 0.44",
            "unit": "ms",
            "extra": "1024x820 view, chose 96000 iterations; min 27.12 ms, max 28.96 ms, 37 samples; INTEL(R) XEON(R) PLATINUM 8573C"
          },
          {
            "name": "auto-iterations/deep-seahorse",
            "value": 183.42,
            "range": "± 0.45",
            "unit": "ms",
            "extra": "1024x820 view, chose 384000 iterations; min 182.93 ms, max 184.23 ms, 6 samples; INTEL(R) XEON(R) PLATINUM 8573C"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "noreply@anthropic.com",
            "name": "Claude",
            "username": "claude"
          },
          "committer": {
            "email": "marcostraverso2003@gmail.com",
            "name": "Marcos Traverso",
            "username": "mtraverso3"
          },
          "distinct": true,
          "id": "b98af76d1407a7b85855d5f34c2a66e59f67abcb",
          "message": "Make videos that zoom into a view\n\nCo-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01X4NNUwG5hfYYmPSkppksDW",
          "timestamp": "2026-12-25T02:13:57-08:00",
          "tree_id": "6aaf12c1fb4ddbdab8b8633e984d1bf7eed2015c",
          "url": "https://github.com/mtraverso3/mandelbrot/commit/b98af76d1407a7b85855d5f34c2a66e59f67abcb"
        },
        "date": 1798193800171,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "render/mandelbrot/normal",
            "value": 70.5,
            "range": "± 6.37",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 66.81 ms, max 92.82 ms, 14 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mandelbrot/flat",
            "value": 40.79,
            "range": "± 0.51",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 40.67 ms, max 42.91 ms, 25 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mini-mandelbrot/normal",
            "value": 898.59,
            "range": "± 37.88",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 892.40 ms, max 992.89 ms, 5 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mini-mandelbrot/flat",
            "value": 571.02,
            "range": "± 2.16",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 570.25 ms, max 575.42 ms, 5 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/spirals/normal",
            "value": 838.1,
            "range": "± 10.76",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 836.47 ms, max 864.78 ms, 5 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/quad-spiral/normal",
            "value": 582.59,
            "range": "± 5.45",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 572.74 ms, max 585.74 ms, 5 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mandelbrot/normal/1-thread",
            "value": 169.65,
            "range": "± 0.11",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 1 threads; min 169.43 ms, max 169.77 ms, 6 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mandelbrot/normal/full-res",
            "value": 852.47,
            "range": "± 5.33",
            "unit": "ms",
            "extra": "4096x3280, 1500 iterations, 4 threads; min 850.26 ms, max 862.51 ms, 3 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/deep-seahorse/normal",
            "value": 594.95,
            "range": "± 3.08",
            "unit": "ms",
            "extra": "320x256, 30000 iterations, 4 threads; min 589.08 ms, max 596.12 ms, 3 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/misiurewicz-1e100/normal",
            "value": 132.72,
            "range": "± 1.95",
            "unit": "ms",
            "extra": "1024x820, 3000 iterations, 4 threads; min 130.18 ms, max 136.71 ms, 8 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "encode/png/full-res",
            "value": 55.88,
            "range": "± 0.9",
            "unit": "ms",
            "extra": "4096x3280, 5369 KiB; min 55.65 ms, max 58.76 ms, 18 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "downsample/lanczos3/full-res",
            "value": 104.25,
            "range": "± 1.23",
            "unit": "ms",
            "extra": "4096x3280 -> 2048x1640; min 102.77 ms, max 106.33 ms, 10 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "auto-iterations/mini-mandelbrot",
            "value": 22.74,
            "range": "± 0.46",
            "unit": "ms",
            "extra": "1024x820 view, chose 96000 iterations; min 22.47 ms, max 25.21 ms, 44 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "auto-iterations/deep-seahorse",
            "value": 179.92,
            "range": "± 1.31",
            "unit": "ms",
            "extra": "1024x820 view, chose 384000 iterations; min 179.33 ms, max 183.15 ms, 6 samples; AMD EPYC 7763 64-Core Processor"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "noreply@anthropic.com",
            "name": "Claude",
            "username": "claude"
          },
          "committer": {
            "email": "marcostraverso2003@gmail.com",
            "name": "Marcos Traverso",
            "username": "mtraverso3"
          },
          "distinct": true,
          "id": "88808c4e74574b3edc436ed3e515f1bbe5cd809c",
          "message": "Load each file once and retry workers that fail to load\n\nEvery CPU worker fetched its scripts and the wasm again, about 90 requests per\npage load, so loading the page twice in 10 s hit the site's limit of 100. The\nrefused workers then failed with 'Render worker failed: undefined'.\n\nAssets now live under a directory named after their contents and are cached for\ngood, the page compiles the wasm once for all workers, and those only start when\nthere is work for the CPU.\n\nCo-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01X4NNUvn3jENEaKRYP6pK7B",
          "timestamp": "2026-12-25T02:23:46-08:00",
          "tree_id": "809d75aa5b92cd8995756a73ecd85ce160c95600",
          "url": "https://github.com/mtraverso3/mandelbrot/commit/88808c4e74574b3edc436ed3e515f1bbe5cd809c"
        },
        "date": 1798194372028,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "render/mandelbrot/normal",
            "value": 65.02,
            "range": "± 6.51",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 63.83 ms, max 89.74 ms, 15 samples; INTEL(R) XEON(R) PLATINUM 8573C"
          },
          {
            "name": "render/mandelbrot/flat",
            "value": 36.95,
            "range": "± 0.66",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 36.30 ms, max 39.10 ms, 27 samples; INTEL(R) XEON(R) PLATINUM 8573C"
          },
          {
            "name": "render/mini-mandelbrot/normal",
            "value": 857.5,
            "range": "± 41.18",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 844.34 ms, max 955.92 ms, 5 samples; INTEL(R) XEON(R) PLATINUM 8573C"
          },
          {
            "name": "render/mini-mandelbrot/flat",
            "value": 520.64,
            "range": "± 11.58",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 519.14 ms, max 549.18 ms, 5 samples; INTEL(R) XEON(R) PLATINUM 8573C"
          },
          {
            "name": "render/spirals/normal",
            "value": 823.33,
            "range": "± 8.83",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 803.93 ms, max 829.89 ms, 5 samples; INTEL(R) XEON(R) PLATINUM 8573C"
          },
          {
            "name": "render/quad-spiral/normal",
            "value": 555.1,
            "range": "± 6.25",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 549.82 ms, max 568.22 ms, 5 samples; INTEL(R) XEON(R) PLATINUM 8573C"
          },
          {
            "name": "render/mandelbrot/normal/1-thread",
            "value": 158.23,
            "range": "± 0.4",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 1 threads; min 157.63 ms, max 158.71 ms, 7 samples; INTEL(R) XEON(R) PLATINUM 8573C"
          },
          {
            "name": "render/mandelbrot/normal/full-res",
            "value": 827.02,
            "range": "± 7.15",
            "unit": "ms",
            "extra": "4096x3280, 1500 iterations, 4 threads; min 813.19 ms, max 829.42 ms, 3 samples; INTEL(R) XEON(R) PLATINUM 8573C"
          },
          {
            "name": "render/deep-seahorse/normal",
            "value": 611.31,
            "range": "± 2.88",
            "unit": "ms",
            "extra": "320x256, 30000 iterations, 4 threads; min 605.77 ms, max 612.33 ms, 3 samples; INTEL(R) XEON(R) PLATINUM 8573C"
          },
          {
            "name": "render/misiurewicz-1e100/normal",
            "value": 137.6,
            "range": "± 1.16",
            "unit": "ms",
            "extra": "1024x820, 3000 iterations, 4 threads; min 136.53 ms, max 140.09 ms, 8 samples; INTEL(R) XEON(R) PLATINUM 8573C"
          },
          {
            "name": "encode/png/full-res",
            "value": 62.88,
            "range": "± 1.07",
            "unit": "ms",
            "extra": "4096x3280, 5369 KiB; min 62.39 ms, max 66.68 ms, 16 samples; INTEL(R) XEON(R) PLATINUM 8573C"
          },
          {
            "name": "downsample/lanczos3/full-res",
            "value": 102.69,
            "range": "± 1.1",
            "unit": "ms",
            "extra": "4096x3280 -> 2048x1640; min 101.03 ms, max 104.43 ms, 10 samples; INTEL(R) XEON(R) PLATINUM 8573C"
          },
          {
            "name": "auto-iterations/mini-mandelbrot",
            "value": 27.93,
            "range": "± 0.58",
            "unit": "ms",
            "extra": "1024x820 view, chose 96000 iterations; min 27.44 ms, max 30.01 ms, 36 samples; INTEL(R) XEON(R) PLATINUM 8573C"
          },
          {
            "name": "auto-iterations/deep-seahorse",
            "value": 188.66,
            "range": "± 1.38",
            "unit": "ms",
            "extra": "1024x820 view, chose 384000 iterations; min 186.78 ms, max 190.53 ms, 6 samples; INTEL(R) XEON(R) PLATINUM 8573C"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "noreply@anthropic.com",
            "name": "Claude",
            "username": "claude"
          },
          "committer": {
            "email": "marcostraverso2003@gmail.com",
            "name": "Marcos Traverso",
            "username": "mtraverso3"
          },
          "distinct": true,
          "id": "1fc71a9f75cbb0bb1a0a8701ce7b5606e90bfd9d",
          "message": "Repack unfinished pixels between short GPU passes\n\nA GPU runs pixels in groups that take as long as their slowest one. In\ndetailed views only 31 to 58% of that time went into pixels that were\nstill iterating. Each pass now lists the pixels it leaves unfinished, and\nthe next one takes on just those, packed together. The first passes are\nshort, as most pixels finish early.\n\nLater submissions run more steps once few pixels are left, which takes\nfewer round trips. Finished pixels no longer store their state.\n\nCo-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01X4NNUwSQJiMfqWtoLz6AdX",
          "timestamp": "2026-12-25T02:26:54-08:00",
          "tree_id": "7ac6292a33438f0742dfcb2c62c705e8b0f8c2e7",
          "url": "https://github.com/mtraverso3/mandelbrot/commit/1fc71a9f75cbb0bb1a0a8701ce7b5606e90bfd9d"
        },
        "date": 1798194581852,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "render/mandelbrot/normal",
            "value": 56.75,
            "range": "± 4.8",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 56.02 ms, max 72.53 ms, 18 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/mandelbrot/flat",
            "value": 34.54,
            "range": "± 0.84",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 34.40 ms, max 36.91 ms, 29 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/mini-mandelbrot/normal",
            "value": 771.28,
            "range": "± 19.65",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 764.47 ms, max 808.39 ms, 5 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/mini-mandelbrot/flat",
            "value": 483.74,
            "range": "± 2.32",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 481.16 ms, max 488.30 ms, 5 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/spirals/normal",
            "value": 729.89,
            "range": "± 9.62",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 711.53 ms, max 736.44 ms, 5 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/quad-spiral/normal",
            "value": 500.79,
            "range": "± 7.42",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 486.82 ms, max 502.98 ms, 5 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/mandelbrot/normal/1-thread",
            "value": 138.16,
            "range": "± 0.19",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 1 threads; min 137.99 ms, max 138.62 ms, 8 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/mandelbrot/normal/full-res",
            "value": 720.11,
            "range": "± 5.49",
            "unit": "ms",
            "extra": "4096x3280, 1500 iterations, 4 threads; min 709.19 ms, max 721.45 ms, 3 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/deep-seahorse/normal",
            "value": 447.11,
            "range": "± 0.53",
            "unit": "ms",
            "extra": "320x256, 30000 iterations, 4 threads; min 446.15 ms, max 447.40 ms, 3 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/misiurewicz-1e100/normal",
            "value": 109.8,
            "range": "± 0.95",
            "unit": "ms",
            "extra": "1024x820, 3000 iterations, 4 threads; min 108.32 ms, max 111.63 ms, 10 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "encode/png/full-res",
            "value": 46.71,
            "range": "± 0.7",
            "unit": "ms",
            "extra": "4096x3280, 5369 KiB; min 46.58 ms, max 48.93 ms, 22 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "downsample/lanczos3/full-res",
            "value": 83.82,
            "range": "± 3.27",
            "unit": "ms",
            "extra": "4096x3280 -> 2048x1640; min 82.89 ms, max 95.39 ms, 12 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "auto-iterations/mini-mandelbrot",
            "value": 24.83,
            "range": "± 0.77",
            "unit": "ms",
            "extra": "1024x820 view, chose 96000 iterations; min 22.07 ms, max 26.10 ms, 41 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "auto-iterations/deep-seahorse",
            "value": 140.34,
            "range": "± 3.14",
            "unit": "ms",
            "extra": "1024x820 view, chose 384000 iterations; min 138.95 ms, max 149.37 ms, 8 samples; AMD EPYC 9V74 80-Core Processor"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "noreply@anthropic.com",
            "name": "Claude",
            "username": "claude"
          },
          "committer": {
            "email": "marcostraverso2003@gmail.com",
            "name": "Marcos Traverso",
            "username": "mtraverso3"
          },
          "distinct": true,
          "id": "2ddea4f3bf5c3e2d9c96bcc4d65bc3590c4e3b7f",
          "message": "Simplify the menu\n\nCo-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01X4NNUwG5hfYYmPSkppksDW",
          "timestamp": "2026-12-25T02:27:12-08:00",
          "tree_id": "b6dce5090ba63d51ee223aaf5e5d97539e3843a3",
          "url": "https://github.com/mtraverso3/mandelbrot/commit/2ddea4f3bf5c3e2d9c96bcc4d65bc3590c4e3b7f"
        },
        "date": 1798194723375,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "render/mandelbrot/normal",
            "value": 68.82,
            "range": "± 6.89",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 66.66 ms, max 90.44 ms, 14 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mandelbrot/flat",
            "value": 40.88,
            "range": "± 0.89",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 40.63 ms, max 43.19 ms, 25 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mini-mandelbrot/normal",
            "value": 900.6,
            "range": "± 29.65",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 892.28 ms, max 968.69 ms, 5 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mini-mandelbrot/flat",
            "value": 572.19,
            "range": "± 1.16",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 569.85 ms, max 573.37 ms, 5 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/spirals/normal",
            "value": 836.36,
            "range": "± 1.98",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 834.58 ms, max 840.12 ms, 5 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/quad-spiral/normal",
            "value": 573.51,
            "range": "± 8.81",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 572.41 ms, max 592.48 ms, 5 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mandelbrot/normal/1-thread",
            "value": 169.95,
            "range": "± 1.08",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 1 threads; min 169.36 ms, max 172.28 ms, 6 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mandelbrot/normal/full-res",
            "value": 859.11,
            "range": "± 7.01",
            "unit": "ms",
            "extra": "4096x3280, 1500 iterations, 4 threads; min 848.00 ms, max 864.89 ms, 3 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/deep-seahorse/normal",
            "value": 594.34,
            "range": "± 3.68",
            "unit": "ms",
            "extra": "320x256, 30000 iterations, 4 threads; min 590.29 ms, max 599.30 ms, 3 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/misiurewicz-1e100/normal",
            "value": 131.84,
            "range": "± 1.35",
            "unit": "ms",
            "extra": "1024x820, 3000 iterations, 4 threads; min 129.59 ms, max 134.26 ms, 8 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "encode/png/full-res",
            "value": 55.8,
            "range": "± 1.06",
            "unit": "ms",
            "extra": "4096x3280, 5369 KiB; min 55.62 ms, max 59.47 ms, 18 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "downsample/lanczos3/full-res",
            "value": 102.4,
            "range": "± 2.02",
            "unit": "ms",
            "extra": "4096x3280 -> 2048x1640; min 101.39 ms, max 108.85 ms, 10 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "auto-iterations/mini-mandelbrot",
            "value": 22.76,
            "range": "± 0.67",
            "unit": "ms",
            "extra": "1024x820 view, chose 96000 iterations; min 22.44 ms, max 26.51 ms, 44 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "auto-iterations/deep-seahorse",
            "value": 181.23,
            "range": "± 1.61",
            "unit": "ms",
            "extra": "1024x820 view, chose 384000 iterations; min 180.93 ms, max 185.50 ms, 6 samples; AMD EPYC 7763 64-Core Processor"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "noreply@anthropic.com",
            "name": "Claude",
            "username": "claude"
          },
          "committer": {
            "email": "marcostraverso2003@gmail.com",
            "name": "Marcos Traverso",
            "username": "mtraverso3"
          },
          "distinct": true,
          "id": "695d23b8803a69b2b1e74d6b7f362a205b0e0ab8",
          "message": "Fix shattered minibrots in deep GPU renders\n\nOffsets were kept in plain f32 for good once they had grown past 2^-64, but\nnear a minibrot they shrink again once a period, by which both they and the\npixel's own offset underflowed. They now go back to a separate exponent.\n\nCo-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01X4NNUz8j2G1BmN5z5La242",
          "timestamp": "2026-12-25T02:32:36-08:00",
          "tree_id": "4d0456a75184576c0dfcd9ae55c59411fe8c3285",
          "url": "https://github.com/mtraverso3/mandelbrot/commit/695d23b8803a69b2b1e74d6b7f362a205b0e0ab8"
        },
        "date": 1798194928073,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "render/mandelbrot/normal",
            "value": 54.42,
            "range": "± 2.72",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 54.07 ms, max 65.36 ms, 19 samples; INTEL(R) XEON(R) PLATINUM 8573C"
          },
          {
            "name": "render/mandelbrot/flat",
            "value": 31.35,
            "range": "± 0.65",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 31.17 ms, max 33.12 ms, 32 samples; INTEL(R) XEON(R) PLATINUM 8573C"
          },
          {
            "name": "render/mini-mandelbrot/normal",
            "value": 719.13,
            "range": "± 36.69",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 718.80 ms, max 810.90 ms, 5 samples; INTEL(R) XEON(R) PLATINUM 8573C"
          },
          {
            "name": "render/mini-mandelbrot/flat",
            "value": 439.19,
            "range": "± 0.41",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 438.60 ms, max 439.62 ms, 5 samples; INTEL(R) XEON(R) PLATINUM 8573C"
          },
          {
            "name": "render/spirals/normal",
            "value": 672.59,
            "range": "± 8.65",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 668.51 ms, max 688.71 ms, 5 samples; INTEL(R) XEON(R) PLATINUM 8573C"
          },
          {
            "name": "render/quad-spiral/normal",
            "value": 470.75,
            "range": "± 7.44",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 458.22 ms, max 477.40 ms, 5 samples; INTEL(R) XEON(R) PLATINUM 8573C"
          },
          {
            "name": "render/mandelbrot/normal/1-thread",
            "value": 133.72,
            "range": "± 0.62",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 1 threads; min 133.34 ms, max 134.87 ms, 8 samples; INTEL(R) XEON(R) PLATINUM 8573C"
          },
          {
            "name": "render/mandelbrot/normal/full-res",
            "value": 683.8,
            "range": "± 3.55",
            "unit": "ms",
            "extra": "4096x3280, 1500 iterations, 4 threads; min 679.82 ms, max 688.50 ms, 3 samples; INTEL(R) XEON(R) PLATINUM 8573C"
          },
          {
            "name": "render/deep-seahorse/normal",
            "value": 511.04,
            "range": "± 9.15",
            "unit": "ms",
            "extra": "320x256, 30000 iterations, 4 threads; min 503.19 ms, max 525.29 ms, 3 samples; INTEL(R) XEON(R) PLATINUM 8573C"
          },
          {
            "name": "render/misiurewicz-1e100/normal",
            "value": 118.36,
            "range": "± 1.13",
            "unit": "ms",
            "extra": "1024x820, 3000 iterations, 4 threads; min 115.34 ms, max 119.62 ms, 9 samples; INTEL(R) XEON(R) PLATINUM 8573C"
          },
          {
            "name": "encode/png/full-res",
            "value": 51.37,
            "range": "± 1.11",
            "unit": "ms",
            "extra": "4096x3280, 5369 KiB; min 51.13 ms, max 55.91 ms, 20 samples; INTEL(R) XEON(R) PLATINUM 8573C"
          },
          {
            "name": "downsample/lanczos3/full-res",
            "value": 87.28,
            "range": "± 1.73",
            "unit": "ms",
            "extra": "4096x3280 -> 2048x1640; min 85.46 ms, max 91.29 ms, 12 samples; INTEL(R) XEON(R) PLATINUM 8573C"
          },
          {
            "name": "auto-iterations/mini-mandelbrot",
            "value": 23.64,
            "range": "± 0.44",
            "unit": "ms",
            "extra": "1024x820 view, chose 96000 iterations; min 23.40 ms, max 25.03 ms, 42 samples; INTEL(R) XEON(R) PLATINUM 8573C"
          },
          {
            "name": "auto-iterations/deep-seahorse",
            "value": 157.27,
            "range": "± 1.14",
            "unit": "ms",
            "extra": "1024x820 view, chose 384000 iterations; min 156.44 ms, max 159.38 ms, 7 samples; INTEL(R) XEON(R) PLATINUM 8573C"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "noreply@anthropic.com",
            "name": "Claude",
            "username": "claude"
          },
          "committer": {
            "email": "marcostraverso2003@gmail.com",
            "name": "Marcos Traverso",
            "username": "mtraverso3"
          },
          "distinct": true,
          "id": "b9cde42a62b3c167722abb718062bc1a332fd257",
          "message": "Go on with the sampled points when raising the iteration limit\n\nChoosing the limit and color bands followed all 2,560 sampled points from\nthe start again at every limit. Points now go on from where a higher limit\ncan first make a difference, which gives exactly the same outcomes, and\nshallow views follow several points side by side.\n\nCo-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01X4NNUyc62hqzseM1mVg1gR",
          "timestamp": "2026-12-25T02:33:25-08:00",
          "tree_id": "4b3e80ff01e1a647080518e8381675fac333539e",
          "url": "https://github.com/mtraverso3/mandelbrot/commit/b9cde42a62b3c167722abb718062bc1a332fd257"
        },
        "date": 1798195083593,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "render/mandelbrot/normal",
            "value": 45.81,
            "range": "± 2.72",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 44.39 ms, max 57.44 ms, 22 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/mandelbrot/flat",
            "value": 27.43,
            "range": "± 0.61",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 26.97 ms, max 29.41 ms, 37 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/mini-mandelbrot/normal",
            "value": 642.29,
            "range": "± 1.29",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 641.15 ms, max 644.79 ms, 5 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/mini-mandelbrot/flat",
            "value": 410.27,
            "range": "± 16.24",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 394.44 ms, max 436.38 ms, 5 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/spirals/normal",
            "value": 601.97,
            "range": "± 3.78",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 595.40 ms, max 607.30 ms, 5 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/quad-spiral/normal",
            "value": 418.52,
            "range": "± 4.81",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 406.41 ms, max 418.85 ms, 5 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/mandelbrot/normal/1-thread",
            "value": 111.31,
            "range": "± 1.25",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 1 threads; min 110.80 ms, max 114.96 ms, 9 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/mandelbrot/normal/full-res",
            "value": 568.39,
            "range": "± 4.18",
            "unit": "ms",
            "extra": "4096x3280, 1500 iterations, 4 threads; min 567.70 ms, max 576.90 ms, 3 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/deep-seahorse/normal",
            "value": 336.25,
            "range": "± 4.35",
            "unit": "ms",
            "extra": "320x256, 30000 iterations, 4 threads; min 336.19 ms, max 345.45 ms, 3 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/misiurewicz-1e100/normal",
            "value": 90.27,
            "range": "± 0.69",
            "unit": "ms",
            "extra": "1024x820, 3000 iterations, 4 threads; min 89.18 ms, max 91.09 ms, 12 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "encode/png/full-res",
            "value": 41.56,
            "range": "± 0.63",
            "unit": "ms",
            "extra": "4096x3280, 5369 KiB; min 41.11 ms, max 43.61 ms, 24 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "downsample/lanczos3/full-res",
            "value": 69.54,
            "range": "± 0.96",
            "unit": "ms",
            "extra": "4096x3280 -> 2048x1640; min 68.11 ms, max 71.35 ms, 15 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "auto-iterations/mini-mandelbrot",
            "value": 9.35,
            "range": "± 0.27",
            "unit": "ms",
            "extra": "1024x820 view, chose 96000 iterations; min 9.15 ms, max 10.67 ms, 50 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "auto-iterations/deep-seahorse",
            "value": 71.66,
            "range": "± 1.23",
            "unit": "ms",
            "extra": "1024x820 view, chose 384000 iterations; min 70.33 ms, max 75.53 ms, 14 samples; AMD EPYC 9V45 96-Core Processor"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "noreply@anthropic.com",
            "name": "Claude",
            "username": "claude"
          },
          "committer": {
            "email": "marcostraverso2003@gmail.com",
            "name": "Marcos Traverso",
            "username": "mtraverso3"
          },
          "distinct": true,
          "id": "654712bd7538014c523b2cedb9d8a877e1d18ec9",
          "message": "Store zoom with its own exponent\n\nAn f64 ends at 1e308, and a view's width at 1e-308. Zooms and distances\nbetween coordinates now have a mantissa and an exponent of their own, so\nboth can go deeper later. The deepest zoom stays 1e250 for now, and\npictures and links stay the same.\n\nOn the page, zooms are decimal strings like coordinates, and distances\nare fractions of the view's width. Auto zoom counts in doublings.\n\nCo-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>",
          "timestamp": "2026-12-25T02:40:52-08:00",
          "tree_id": "4f1807ac2edae4a8df1eecc1fc9ff35638af1ec0",
          "url": "https://github.com/mtraverso3/mandelbrot/commit/654712bd7538014c523b2cedb9d8a877e1d18ec9"
        },
        "date": 1798195425730,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "render/mandelbrot/normal",
            "value": 68.37,
            "range": "± 8.79",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 67.35 ms, max 100.45 ms, 14 samples; INTEL(R) XEON(R) PLATINUM 8573C"
          },
          {
            "name": "render/mandelbrot/flat",
            "value": 38.93,
            "range": "± 0.66",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 38.59 ms, max 41.32 ms, 26 samples; INTEL(R) XEON(R) PLATINUM 8573C"
          },
          {
            "name": "render/mini-mandelbrot/normal",
            "value": 896.64,
            "range": "± 22.31",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 892.82 ms, max 941.52 ms, 5 samples; INTEL(R) XEON(R) PLATINUM 8573C"
          },
          {
            "name": "render/mini-mandelbrot/flat",
            "value": 554.68,
            "range": "± 2.21",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 553.34 ms, max 558.44 ms, 5 samples; INTEL(R) XEON(R) PLATINUM 8573C"
          },
          {
            "name": "render/spirals/normal",
            "value": 835.72,
            "range": "± 12.21",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 833.44 ms, max 865.59 ms, 5 samples; INTEL(R) XEON(R) PLATINUM 8573C"
          },
          {
            "name": "render/quad-spiral/normal",
            "value": 586.55,
            "range": "± 9.71",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 568.46 ms, max 592.32 ms, 5 samples; INTEL(R) XEON(R) PLATINUM 8573C"
          },
          {
            "name": "render/mandelbrot/normal/1-thread",
            "value": 166.13,
            "range": "± 2.31",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 1 threads; min 164.53 ms, max 171.56 ms, 6 samples; INTEL(R) XEON(R) PLATINUM 8573C"
          },
          {
            "name": "render/mandelbrot/normal/full-res",
            "value": 854.76,
            "range": "± 8.62",
            "unit": "ms",
            "extra": "4096x3280, 1500 iterations, 4 threads; min 841.03 ms, max 861.80 ms, 3 samples; INTEL(R) XEON(R) PLATINUM 8573C"
          },
          {
            "name": "render/deep-seahorse/normal",
            "value": 617.68,
            "range": "± 4.51",
            "unit": "ms",
            "extra": "320x256, 30000 iterations, 4 threads; min 616.76 ms, max 626.75 ms, 3 samples; INTEL(R) XEON(R) PLATINUM 8573C"
          },
          {
            "name": "render/misiurewicz-1e100/normal",
            "value": 140.8,
            "range": "± 1.11",
            "unit": "ms",
            "extra": "1024x820, 3000 iterations, 4 threads; min 139.22 ms, max 142.11 ms, 8 samples; INTEL(R) XEON(R) PLATINUM 8573C"
          },
          {
            "name": "encode/png/full-res",
            "value": 63.54,
            "range": "± 0.8",
            "unit": "ms",
            "extra": "4096x3280, 5369 KiB; min 63.32 ms, max 66.32 ms, 16 samples; INTEL(R) XEON(R) PLATINUM 8573C"
          },
          {
            "name": "downsample/lanczos3/full-res",
            "value": 100.38,
            "range": "± 0.84",
            "unit": "ms",
            "extra": "4096x3280 -> 2048x1640; min 99.44 ms, max 102.44 ms, 10 samples; INTEL(R) XEON(R) PLATINUM 8573C"
          },
          {
            "name": "auto-iterations/mini-mandelbrot",
            "value": 12.54,
            "range": "± 0.56",
            "unit": "ms",
            "extra": "1024x820 view, chose 96000 iterations; min 12.25 ms, max 15.93 ms, 50 samples; INTEL(R) XEON(R) PLATINUM 8573C"
          },
          {
            "name": "auto-iterations/deep-seahorse",
            "value": 130.79,
            "range": "± 1.88",
            "unit": "ms",
            "extra": "1024x820 view, chose 384000 iterations; min 129.93 ms, max 136.25 ms, 8 samples; INTEL(R) XEON(R) PLATINUM 8573C"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "noreply@anthropic.com",
            "name": "Claude",
            "username": "claude"
          },
          "committer": {
            "email": "marcostraverso2003@gmail.com",
            "name": "Marcos Traverso",
            "username": "mtraverso3"
          },
          "distinct": true,
          "id": "6fe258c68d4fcf36e19b8a115a19e782984e5222",
          "message": "Shrink what each worker holds for a deep view\n\nWorkers dropped the last reference orbit only after building the next, and\ncopied its points twice on the way. The wasm heap never shrinks, so they\nkept twice the memory they need. The table of skips also held blocks of a\nsingle iteration, which save nothing over iterating.\n\nComputing square roots without `hypot` also builds the table faster.\n\nCo-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>",
          "timestamp": "2026-12-25T02:47:04-08:00",
          "tree_id": "c8f63709c5d5a452216663f4d44fee40d4a0bffe",
          "url": "https://github.com/mtraverso3/mandelbrot/commit/6fe258c68d4fcf36e19b8a115a19e782984e5222"
        },
        "date": 1798195762333,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "render/mandelbrot/normal",
            "value": 47.81,
            "range": "± 4.04",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 45.12 ms, max 62.66 ms, 21 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/mandelbrot/flat",
            "value": 27.89,
            "range": "± 0.57",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 27.32 ms, max 29.59 ms, 36 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/mini-mandelbrot/normal",
            "value": 665.72,
            "range": "± 24.92",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 645.82 ms, max 716.14 ms, 5 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/mini-mandelbrot/flat",
            "value": 411.91,
            "range": "± 1.48",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 411.33 ms, max 414.96 ms, 5 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/spirals/normal",
            "value": 614.78,
            "range": "± 3.31",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 611.15 ms, max 618.99 ms, 5 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/quad-spiral/normal",
            "value": 428.24,
            "range": "± 5.31",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 419.78 ms, max 436.44 ms, 5 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/mandelbrot/normal/1-thread",
            "value": 114.64,
            "range": "± 1.13",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 1 threads; min 113.69 ms, max 117.49 ms, 9 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/mandelbrot/normal/full-res",
            "value": 577.47,
            "range": "± 9.99",
            "unit": "ms",
            "extra": "4096x3280, 1500 iterations, 4 threads; min 567.34 ms, max 591.70 ms, 3 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/deep-seahorse/normal",
            "value": 364.75,
            "range": "± 0.46",
            "unit": "ms",
            "extra": "320x256, 30000 iterations, 4 threads; min 363.96 ms, max 365.05 ms, 3 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/misiurewicz-1e100/normal",
            "value": 91.03,
            "range": "± 1.3",
            "unit": "ms",
            "extra": "1024x820, 3000 iterations, 4 threads; min 88.69 ms, max 93.28 ms, 12 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "encode/png/full-res",
            "value": 42.76,
            "range": "± 0.91",
            "unit": "ms",
            "extra": "4096x3280, 5369 KiB; min 41.86 ms, max 45.53 ms, 24 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "downsample/lanczos3/full-res",
            "value": 71.82,
            "range": "± 1.28",
            "unit": "ms",
            "extra": "4096x3280 -> 2048x1640; min 71.11 ms, max 75.99 ms, 14 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "auto-iterations/mini-mandelbrot",
            "value": 9.6,
            "range": "± 0.25",
            "unit": "ms",
            "extra": "1024x820 view, chose 96000 iterations; min 9.18 ms, max 10.23 ms, 50 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "auto-iterations/deep-seahorse",
            "value": 74.72,
            "range": "± 1.48",
            "unit": "ms",
            "extra": "1024x820 view, chose 384000 iterations; min 71.93 ms, max 77.60 ms, 14 samples; AMD EPYC 9V45 96-Core Processor"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "noreply@anthropic.com",
            "name": "Claude",
            "username": "claude"
          },
          "committer": {
            "email": "marcostraverso2003@gmail.com",
            "name": "Marcos Traverso",
            "username": "mtraverso3"
          },
          "distinct": true,
          "id": "cfeecf20665ae17050851960a29ad395e7727e5a",
          "message": "Rewrite the viewer's text and calm its styling\n\nLabels, hints and errors are short and literal, the help lists the\ncontrols in two columns, and locations have readable names. The render\ntime moves to the settings, so nothing stands next to the zoom once a\nview is done. The panel loses its blur, borders and symbols.\n\nCo-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>",
          "timestamp": "2026-12-25T02:52:46-08:00",
          "tree_id": "6eeafc4a5239cc94f8663905e8a5f23da80b4a2f",
          "url": "https://github.com/mtraverso3/mandelbrot/commit/cfeecf20665ae17050851960a29ad395e7727e5a"
        },
        "date": 1798196099109,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "render/mandelbrot/normal",
            "value": 70.21,
            "range": "± 2.61",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 67.00 ms, max 75.20 ms, 15 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mandelbrot/flat",
            "value": 41.35,
            "range": "± 0.72",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 41.15 ms, max 43.82 ms, 24 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mini-mandelbrot/normal",
            "value": 901.28,
            "range": "± 1.7",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 900.06 ms, max 904.90 ms, 5 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mini-mandelbrot/flat",
            "value": 577.89,
            "range": "± 1.25",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 575.25 ms, max 578.39 ms, 5 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/spirals/normal",
            "value": 839.71,
            "range": "± 1.32",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 837.78 ms, max 841.75 ms, 5 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/quad-spiral/normal",
            "value": 589.58,
            "range": "± 7.84",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 576.58 ms, max 597.50 ms, 5 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mandelbrot/normal/1-thread",
            "value": 167.1,
            "range": "± 0.45",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 1 threads; min 166.86 ms, max 168.20 ms, 6 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mandelbrot/normal/full-res",
            "value": 861.52,
            "range": "± 5.68",
            "unit": "ms",
            "extra": "4096x3280, 1500 iterations, 4 threads; min 853.26 ms, max 867.08 ms, 3 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/deep-seahorse/normal",
            "value": 637.88,
            "range": "± 51.4",
            "unit": "ms",
            "extra": "320x256, 30000 iterations, 4 threads; min 581.91 ms, max 707.57 ms, 3 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/misiurewicz-1e100/normal",
            "value": 130.94,
            "range": "± 1.34",
            "unit": "ms",
            "extra": "1024x820, 3000 iterations, 4 threads; min 128.43 ms, max 132.14 ms, 8 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "encode/png/full-res",
            "value": 55.23,
            "range": "± 0.91",
            "unit": "ms",
            "extra": "4096x3280, 5369 KiB; min 55.13 ms, max 58.15 ms, 18 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "downsample/lanczos3/full-res",
            "value": 102.61,
            "range": "± 1.25",
            "unit": "ms",
            "extra": "4096x3280 -> 2048x1640; min 101.73 ms, max 105.83 ms, 10 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "auto-iterations/mini-mandelbrot",
            "value": 12.17,
            "range": "± 0.25",
            "unit": "ms",
            "extra": "1024x820 view, chose 96000 iterations; min 11.78 ms, max 12.66 ms, 50 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "auto-iterations/deep-seahorse",
            "value": 129.4,
            "range": "± 0.86",
            "unit": "ms",
            "extra": "1024x820 view, chose 384000 iterations; min 128.66 ms, max 131.09 ms, 8 samples; AMD EPYC 7763 64-Core Processor"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "noreply@anthropic.com",
            "name": "Claude",
            "username": "claude"
          },
          "committer": {
            "email": "marcostraverso2003@gmail.com",
            "name": "Marcos Traverso",
            "username": "mtraverso3"
          },
          "distinct": true,
          "id": "5ce1f7d6fef2aa18cfd4c612a46d7ffc21be0e9c",
          "message": "Fetch the wasm along with the scripts\n\nThe page only asked for it once its scripts had loaded and run.\n\nCo-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>",
          "timestamp": "2026-12-25T03:09:31-08:00",
          "tree_id": "f2f205d2cb7d984cd6eef59075b514bdb1e39e58",
          "url": "https://github.com/mtraverso3/mandelbrot/commit/5ce1f7d6fef2aa18cfd4c612a46d7ffc21be0e9c"
        },
        "date": 1798197117083,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "render/mandelbrot/normal",
            "value": 74.69,
            "range": "± 10.39",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 68.41 ms, max 95.58 ms, 13 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mandelbrot/flat",
            "value": 41.58,
            "range": "± 0.91",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 41.24 ms, max 43.80 ms, 24 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mini-mandelbrot/normal",
            "value": 903.99,
            "range": "± 12.73",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 898.43 ms, max 933.29 ms, 5 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mini-mandelbrot/flat",
            "value": 577.87,
            "range": "± 0.84",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 575.82 ms, max 578.06 ms, 5 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/spirals/normal",
            "value": 843.97,
            "range": "± 2.71",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 839.08 ms, max 846.18 ms, 5 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/quad-spiral/normal",
            "value": 593.14,
            "range": "± 6.6",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 577.45 ms, max 595.20 ms, 5 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mandelbrot/normal/1-thread",
            "value": 167.3,
            "range": "± 0.62",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 1 threads; min 166.80 ms, max 168.37 ms, 6 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mandelbrot/normal/full-res",
            "value": 856.79,
            "range": "± 8.72",
            "unit": "ms",
            "extra": "4096x3280, 1500 iterations, 4 threads; min 854.45 ms, max 874.01 ms, 3 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/deep-seahorse/normal",
            "value": 579.31,
            "range": "± 4.51",
            "unit": "ms",
            "extra": "320x256, 30000 iterations, 4 threads; min 573.90 ms, max 584.96 ms, 3 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/misiurewicz-1e100/normal",
            "value": 130.61,
            "range": "± 1",
            "unit": "ms",
            "extra": "1024x820, 3000 iterations, 4 threads; min 128.42 ms, max 131.23 ms, 8 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "encode/png/full-res",
            "value": 55.31,
            "range": "± 0.85",
            "unit": "ms",
            "extra": "4096x3280, 5369 KiB; min 55.11 ms, max 58.12 ms, 18 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "downsample/lanczos3/full-res",
            "value": 103.78,
            "range": "± 1.75",
            "unit": "ms",
            "extra": "4096x3280 -> 2048x1640; min 102.03 ms, max 108.27 ms, 10 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "auto-iterations/mini-mandelbrot",
            "value": 12.28,
            "range": "± 0.35",
            "unit": "ms",
            "extra": "1024x820 view, chose 96000 iterations; min 11.66 ms, max 13.52 ms, 50 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "auto-iterations/deep-seahorse",
            "value": 129.95,
            "range": "± 0.7",
            "unit": "ms",
            "extra": "1024x820 view, chose 384000 iterations; min 128.71 ms, max 130.85 ms, 8 samples; AMD EPYC 7763 64-Core Processor"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "noreply@anthropic.com",
            "name": "Claude",
            "username": "claude"
          },
          "committer": {
            "email": "marcostraverso2003@gmail.com",
            "name": "Marcos Traverso",
            "username": "mtraverso3"
          },
          "distinct": true,
          "id": "0736df87069153cf164ccef71bbe63c959d23eaa",
          "message": "Offer the other fractals on the page\n\nThe location list groups whole fractals and places, among them two in the\nBurning Ship. Links name the fractal, unless it is the Mandelbrot set, so\nexisting links stay the same. The search for minibrots is hidden where it\ndoes not work.\n\nCo-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>",
          "timestamp": "2026-12-25T03:14:12-08:00",
          "tree_id": "857d6c6b38ce7e73c612b076e832215e5942000c",
          "url": "https://github.com/mtraverso3/mandelbrot/commit/0736df87069153cf164ccef71bbe63c959d23eaa"
        },
        "date": 1798197397878,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "render/mandelbrot/normal",
            "value": 52.15,
            "range": "± 3.47",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 50.02 ms, max 62.80 ms, 19 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/mandelbrot/flat",
            "value": 48.67,
            "range": "± 0.74",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 48.44 ms, max 52.00 ms, 21 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/mini-mandelbrot/normal",
            "value": 675.41,
            "range": "± 1.58",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 673.26 ms, max 677.01 ms, 5 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/mini-mandelbrot/flat",
            "value": 770.47,
            "range": "± 27.86",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 769.33 ms, max 839.68 ms, 5 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/spirals/normal",
            "value": 646.15,
            "range": "± 7.19",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 629.84 ms, max 650.58 ms, 5 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/quad-spiral/normal",
            "value": 444.29,
            "range": "± 4.74",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 432.28 ms, max 444.64 ms, 5 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/mandelbrot/normal/1-thread",
            "value": 120.59,
            "range": "± 0.43",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 1 threads; min 120.34 ms, max 121.63 ms, 9 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/mandelbrot/normal/full-res",
            "value": 640.44,
            "range": "± 1.47",
            "unit": "ms",
            "extra": "4096x3280, 1500 iterations, 4 threads; min 638.56 ms, max 642.15 ms, 3 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/deep-seahorse/normal",
            "value": 492.9,
            "range": "± 0.71",
            "unit": "ms",
            "extra": "320x256, 30000 iterations, 4 threads; min 492.19 ms, max 493.93 ms, 3 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/misiurewicz-1e100/normal",
            "value": 120.58,
            "range": "± 1.04",
            "unit": "ms",
            "extra": "1024x820, 3000 iterations, 4 threads; min 119.22 ms, max 123.03 ms, 9 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "encode/png/full-res",
            "value": 46.63,
            "range": "± 0.73",
            "unit": "ms",
            "extra": "4096x3280, 5369 KiB; min 46.49 ms, max 49.30 ms, 22 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "downsample/lanczos3/full-res",
            "value": 83.29,
            "range": "± 1.17",
            "unit": "ms",
            "extra": "4096x3280 -> 2048x1640; min 82.51 ms, max 86.39 ms, 12 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "auto-iterations/mini-mandelbrot",
            "value": 10.35,
            "range": "± 0.3",
            "unit": "ms",
            "extra": "1024x820 view, chose 96000 iterations; min 9.99 ms, max 11.48 ms, 50 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "auto-iterations/deep-seahorse",
            "value": 97.99,
            "range": "± 0.6",
            "unit": "ms",
            "extra": "1024x820 view, chose 384000 iterations; min 96.57 ms, max 98.42 ms, 11 samples; AMD EPYC 9V74 80-Core Processor"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "noreply@anthropic.com",
            "name": "Claude",
            "username": "claude"
          },
          "committer": {
            "email": "marcostraverso2003@gmail.com",
            "name": "Marcos Traverso",
            "username": "mtraverso3"
          },
          "distinct": true,
          "id": "7e5e43094447e258aa00390fc424a7a86c5b9d4b",
          "message": "Zoom to 1e1000\n\nPast zoom 1e180, offsets and derivatives have an exponent of their own while\nthey are too small for f64, which is only until they have grown. After that\nthe iteration goes on as before, with the same skips. On the GPU they already\nhad exponents.\n\nPoints where the orbit passes too close to 0 for f64 are kept in full.\n\nThe search for minibrots still ends at 1e250.\n\nCo-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>",
          "timestamp": "2026-12-25T03:21:13-08:00",
          "tree_id": "19495faca6375be51f604adc47524e601cbc5b3f",
          "url": "https://github.com/mtraverso3/mandelbrot/commit/7e5e43094447e258aa00390fc424a7a86c5b9d4b"
        },
        "date": 1798197831926,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "render/mandelbrot/normal",
            "value": 52.16,
            "range": "± 3.08",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 50.16 ms, max 64.26 ms, 20 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/mandelbrot/flat",
            "value": 48.73,
            "range": "± 0.94",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 48.59 ms, max 52.38 ms, 21 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/mini-mandelbrot/normal",
            "value": 680.91,
            "range": "± 15.75",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 677.06 ms, max 716.53 ms, 5 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/mini-mandelbrot/flat",
            "value": 769.6,
            "range": "± 3.95",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 769.16 ms, max 779.38 ms, 5 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/spirals/normal",
            "value": 630.22,
            "range": "± 15.28",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 628.44 ms, max 667.69 ms, 5 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/quad-spiral/normal",
            "value": 443.8,
            "range": "± 5.68",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 432.93 ms, max 446.90 ms, 5 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/mandelbrot/normal/1-thread",
            "value": 120.52,
            "range": "± 0.35",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 1 threads; min 120.39 ms, max 121.49 ms, 9 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/mandelbrot/normal/full-res",
            "value": 648.86,
            "range": "± 2.87",
            "unit": "ms",
            "extra": "4096x3280, 1500 iterations, 4 threads; min 647.43 ms, max 654.11 ms, 3 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/deep-seahorse/normal",
            "value": 452.55,
            "range": "± 0.94",
            "unit": "ms",
            "extra": "320x256, 30000 iterations, 4 threads; min 452.42 ms, max 454.48 ms, 3 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/misiurewicz-1e100/normal",
            "value": 106.38,
            "range": "± 1.69",
            "unit": "ms",
            "extra": "1024x820, 3000 iterations, 4 threads; min 104.74 ms, max 110.32 ms, 10 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "encode/png/full-res",
            "value": 47.36,
            "range": "± 0.61",
            "unit": "ms",
            "extra": "4096x3280, 5369 KiB; min 47.21 ms, max 49.77 ms, 22 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "downsample/lanczos3/full-res",
            "value": 85.23,
            "range": "± 2.97",
            "unit": "ms",
            "extra": "4096x3280 -> 2048x1640; min 83.61 ms, max 95.11 ms, 12 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "auto-iterations/mini-mandelbrot",
            "value": 10.31,
            "range": "± 0.25",
            "unit": "ms",
            "extra": "1024x820 view, chose 96000 iterations; min 10.02 ms, max 11.03 ms, 50 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "auto-iterations/deep-seahorse",
            "value": 97.18,
            "range": "± 0.65",
            "unit": "ms",
            "extra": "1024x820 view, chose 384000 iterations; min 95.86 ms, max 98.04 ms, 11 samples; AMD EPYC 9V74 80-Core Processor"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "noreply@anthropic.com",
            "name": "Claude",
            "username": "claude"
          },
          "committer": {
            "email": "marcostraverso2003@gmail.com",
            "name": "Marcos Traverso",
            "username": "mtraverso3"
          },
          "distinct": true,
          "id": "914b073146d95c5a038cb19b03144b05109d3cf5",
          "message": "Stop reference orbits after one period\n\nAn orbit is followed only until it comes back so close to 0 that a point of\nthe view gets there exactly, as the center of a minibrot does after each of\nits periods. Pixels then rebase onto its start without losing precision, so\nthe rest of the orbit up to the limit adds nothing. Deeper views that leave\nthat point behind follow the orbit further from where it stopped.\n\nCo-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>",
          "timestamp": "2026-12-25T03:31:34-08:00",
          "tree_id": "a2788ccaffc0e265c55bc395144b7c5e61fe678b",
          "url": "https://github.com/mtraverso3/mandelbrot/commit/914b073146d95c5a038cb19b03144b05109d3cf5"
        },
        "date": 1798198457690,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "render/mandelbrot/normal",
            "value": 43.06,
            "range": "± 1.89",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 41.59 ms, max 49.76 ms, 24 samples; Intel(R) Xeon(R) 6975P-C"
          },
          {
            "name": "render/mandelbrot/flat",
            "value": 38.59,
            "range": "± 0.73",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 38.34 ms, max 41.32 ms, 26 samples; Intel(R) Xeon(R) 6975P-C"
          },
          {
            "name": "render/mini-mandelbrot/normal",
            "value": 547.73,
            "range": "± 2.89",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 544.00 ms, max 552.59 ms, 5 samples; Intel(R) Xeon(R) 6975P-C"
          },
          {
            "name": "render/mini-mandelbrot/flat",
            "value": 606.93,
            "range": "± 33.56",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 603.95 ms, max 690.66 ms, 5 samples; Intel(R) Xeon(R) 6975P-C"
          },
          {
            "name": "render/spirals/normal",
            "value": 509.32,
            "range": "± 1.43",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 506.56 ms, max 510.49 ms, 5 samples; Intel(R) Xeon(R) 6975P-C"
          },
          {
            "name": "render/quad-spiral/normal",
            "value": 354.83,
            "range": "± 2.4",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 350.51 ms, max 357.90 ms, 5 samples; Intel(R) Xeon(R) 6975P-C"
          },
          {
            "name": "render/mandelbrot/normal/1-thread",
            "value": 98.33,
            "range": "± 0.28",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 1 threads; min 97.95 ms, max 98.85 ms, 11 samples; Intel(R) Xeon(R) 6975P-C"
          },
          {
            "name": "render/mandelbrot/normal/full-res",
            "value": 533.04,
            "range": "± 0.47",
            "unit": "ms",
            "extra": "4096x3280, 1500 iterations, 4 threads; min 532.32 ms, max 533.47 ms, 3 samples; Intel(R) Xeon(R) 6975P-C"
          },
          {
            "name": "render/deep-seahorse/normal",
            "value": 447.39,
            "range": "± 0.78",
            "unit": "ms",
            "extra": "320x256, 30000 iterations, 4 threads; min 446.99 ms, max 448.80 ms, 3 samples; Intel(R) Xeon(R) 6975P-C"
          },
          {
            "name": "render/misiurewicz-1e100/normal",
            "value": 100.62,
            "range": "± 0.64",
            "unit": "ms",
            "extra": "1024x820, 3000 iterations, 4 threads; min 99.64 ms, max 102.15 ms, 10 samples; Intel(R) Xeon(R) 6975P-C"
          },
          {
            "name": "encode/png/full-res",
            "value": 49.17,
            "range": "± 0.56",
            "unit": "ms",
            "extra": "4096x3280, 5369 KiB; min 48.78 ms, max 50.99 ms, 21 samples; Intel(R) Xeon(R) 6975P-C"
          },
          {
            "name": "downsample/lanczos3/full-res",
            "value": 76.67,
            "range": "± 0.86",
            "unit": "ms",
            "extra": "4096x3280 -> 2048x1640; min 75.37 ms, max 78.02 ms, 14 samples; Intel(R) Xeon(R) 6975P-C"
          },
          {
            "name": "auto-iterations/mini-mandelbrot",
            "value": 9.03,
            "range": "± 0.24",
            "unit": "ms",
            "extra": "1024x820 view, chose 96000 iterations; min 8.70 ms, max 9.76 ms, 50 samples; Intel(R) Xeon(R) 6975P-C"
          },
          {
            "name": "auto-iterations/deep-seahorse",
            "value": 88.18,
            "range": "± 0.38",
            "unit": "ms",
            "extra": "1024x820 view, chose 384000 iterations; min 87.70 ms, max 89.07 ms, 12 samples; Intel(R) Xeon(R) 6975P-C"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "noreply@anthropic.com",
            "name": "Claude",
            "username": "claude"
          },
          "committer": {
            "email": "marcostraverso2003@gmail.com",
            "name": "Marcos Traverso",
            "username": "mtraverso3"
          },
          "distinct": true,
          "id": "fa2ad07b4347b07ace7a5cbde6b4d83771a92ab3",
          "message": "Test falling back to the CPU with a view that is still too large\n\nCo-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>",
          "timestamp": "2026-12-25T03:38:47-08:00",
          "tree_id": "756eb732936615bda8a0513ea5ba90e846dac98e",
          "url": "https://github.com/mtraverso3/mandelbrot/commit/fa2ad07b4347b07ace7a5cbde6b4d83771a92ab3"
        },
        "date": 1798198881021,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "render/mandelbrot/normal",
            "value": 38.54,
            "range": "± 2.96",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 37.14 ms, max 50.76 ms, 26 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/mandelbrot/flat",
            "value": 33.78,
            "range": "± 0.84",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 33.50 ms, max 36.96 ms, 30 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/mini-mandelbrot/normal",
            "value": 503.06,
            "range": "± 2.61",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 496.98 ms, max 504.08 ms, 5 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/mini-mandelbrot/flat",
            "value": 532.47,
            "range": "± 16.03",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 521.77 ms, max 564.70 ms, 5 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/spirals/normal",
            "value": 465.8,
            "range": "± 2.64",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 463.97 ms, max 470.65 ms, 5 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/quad-spiral/normal",
            "value": 323.82,
            "range": "± 3.02",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 318.62 ms, max 326.79 ms, 5 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/mandelbrot/normal/1-thread",
            "value": 87.82,
            "range": "± 0.52",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 1 threads; min 86.80 ms, max 88.56 ms, 12 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/mandelbrot/normal/full-res",
            "value": 498.34,
            "range": "± 9.85",
            "unit": "ms",
            "extra": "4096x3280, 1500 iterations, 4 threads; min 479.21 ms, max 501.51 ms, 3 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/deep-seahorse/normal",
            "value": 335.73,
            "range": "± 1.68",
            "unit": "ms",
            "extra": "320x256, 30000 iterations, 4 threads; min 335.66 ms, max 339.25 ms, 3 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/misiurewicz-1e100/normal",
            "value": 82.92,
            "range": "± 0.95",
            "unit": "ms",
            "extra": "1024x820, 3000 iterations, 4 threads; min 81.17 ms, max 85.27 ms, 13 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "encode/png/full-res",
            "value": 40.47,
            "range": "± 0.97",
            "unit": "ms",
            "extra": "4096x3280, 5369 KiB; min 40.24 ms, max 45.21 ms, 25 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "downsample/lanczos3/full-res",
            "value": 67.02,
            "range": "± 1.06",
            "unit": "ms",
            "extra": "4096x3280 -> 2048x1640; min 65.82 ms, max 69.43 ms, 15 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "auto-iterations/mini-mandelbrot",
            "value": 7.83,
            "range": "± 0.32",
            "unit": "ms",
            "extra": "1024x820 view, chose 96000 iterations; min 7.53 ms, max 9.70 ms, 50 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "auto-iterations/deep-seahorse",
            "value": 63.75,
            "range": "± 1.2",
            "unit": "ms",
            "extra": "1024x820 view, chose 384000 iterations; min 62.49 ms, max 67.71 ms, 16 samples; AMD EPYC 9V45 96-Core Processor"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "noreply@anthropic.com",
            "name": "Claude",
            "username": "claude"
          },
          "committer": {
            "email": "marcostraverso2003@gmail.com",
            "name": "Marcos Traverso",
            "username": "mtraverso3"
          },
          "distinct": true,
          "id": "38bb83b0b5464694ea46ee867d02b36e1802d147",
          "message": "Share the sampling of a view between the CPU workers\n\nOne worker followed all the points that choose a view's iteration limit and\ncolor bands while the others waited. Now it hands over what it does not\nfinish within a few milliseconds, and every worker moves on to a higher\nlimit by itself once its own points show that this one is too low.\n\nCo-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>",
          "timestamp": "2026-12-25T03:38:54-08:00",
          "tree_id": "5537e3b16c22c0fd67fab6760f226dc5e6b432c8",
          "url": "https://github.com/mtraverso3/mandelbrot/commit/38bb83b0b5464694ea46ee867d02b36e1802d147"
        },
        "date": 1798199026546,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "render/mandelbrot/normal",
            "value": 38.72,
            "range": "± 3.28",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 37.10 ms, max 54.59 ms, 26 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/mandelbrot/flat",
            "value": 33.67,
            "range": "± 0.7",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 33.29 ms, max 36.35 ms, 30 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/mini-mandelbrot/normal",
            "value": 506.6,
            "range": "± 18.3",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 498.86 ms, max 547.80 ms, 5 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/mini-mandelbrot/flat",
            "value": 520,
            "range": "± 2.66",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 519.06 ms, max 526.44 ms, 5 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/spirals/normal",
            "value": 466.68,
            "range": "± 1.48",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 464.79 ms, max 468.62 ms, 5 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/quad-spiral/normal",
            "value": 322.85,
            "range": "± 3.83",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 317.17 ms, max 326.49 ms, 5 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/mandelbrot/normal/1-thread",
            "value": 88.14,
            "range": "± 0.37",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 1 threads; min 87.82 ms, max 89.03 ms, 12 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/mandelbrot/normal/full-res",
            "value": 479.66,
            "range": "± 1.95",
            "unit": "ms",
            "extra": "4096x3280, 1500 iterations, 4 threads; min 477.15 ms, max 481.91 ms, 3 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/deep-seahorse/normal",
            "value": 340.89,
            "range": "± 4.71",
            "unit": "ms",
            "extra": "320x256, 30000 iterations, 4 threads; min 338.79 ms, max 349.67 ms, 3 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/misiurewicz-1e100/normal",
            "value": 83.27,
            "range": "± 1.04",
            "unit": "ms",
            "extra": "1024x820, 3000 iterations, 4 threads; min 81.61 ms, max 85.02 ms, 13 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "encode/png/full-res",
            "value": 40.38,
            "range": "± 0.78",
            "unit": "ms",
            "extra": "4096x3280, 5369 KiB; min 40.07 ms, max 42.89 ms, 25 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "downsample/lanczos3/full-res",
            "value": 66.96,
            "range": "± 0.62",
            "unit": "ms",
            "extra": "4096x3280 -> 2048x1640; min 65.31 ms, max 67.41 ms, 15 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "auto-iterations/mini-mandelbrot",
            "value": 7.76,
            "range": "± 0.21",
            "unit": "ms",
            "extra": "1024x820 view, chose 96000 iterations; min 7.57 ms, max 8.69 ms, 50 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "auto-iterations/deep-seahorse",
            "value": 62.74,
            "range": "± 0.46",
            "unit": "ms",
            "extra": "1024x820 view, chose 384000 iterations; min 62.43 ms, max 63.81 ms, 16 samples; AMD EPYC 9V45 96-Core Processor"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "noreply@anthropic.com",
            "name": "Claude",
            "username": "claude"
          },
          "committer": {
            "email": "marcostraverso2003@gmail.com",
            "name": "Marcos Traverso",
            "username": "mtraverso3"
          },
          "distinct": true,
          "id": "8b4ffbb55ae9c663b577795000dc91c363a60187",
          "message": "Read small GPU outputs back along with the unfinished count\n\nA frame drawn while the view moves waited for the GPU three times: for\nthe count of its sampled points, for the points, and for the count of its\npixels. The points now arrive with their count, which leaves two.\n\nCo-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>",
          "timestamp": "2026-12-25T03:50:44-08:00",
          "tree_id": "159dc844d7f1251bc97748ae033da39295fe15e4",
          "url": "https://github.com/mtraverso3/mandelbrot/commit/8b4ffbb55ae9c663b577795000dc91c363a60187"
        },
        "date": 1798199616141,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "render/mandelbrot/normal",
            "value": 43.08,
            "range": "± 2.51",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 41.78 ms, max 54.45 ms, 23 samples; Intel(R) Xeon(R) 6975P-C"
          },
          {
            "name": "render/mandelbrot/flat",
            "value": 38.44,
            "range": "± 0.66",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 38.23 ms, max 40.93 ms, 26 samples; Intel(R) Xeon(R) 6975P-C"
          },
          {
            "name": "render/mini-mandelbrot/normal",
            "value": 545.61,
            "range": "± 1.76",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 542.29 ms, max 547.15 ms, 5 samples; Intel(R) Xeon(R) 6975P-C"
          },
          {
            "name": "render/mini-mandelbrot/flat",
            "value": 611.03,
            "range": "± 19.02",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 604.50 ms, max 647.59 ms, 5 samples; Intel(R) Xeon(R) 6975P-C"
          },
          {
            "name": "render/spirals/normal",
            "value": 509.67,
            "range": "± 6.83",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 505.78 ms, max 525.50 ms, 5 samples; Intel(R) Xeon(R) 6975P-C"
          },
          {
            "name": "render/quad-spiral/normal",
            "value": 349.48,
            "range": "± 2.3",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 349.19 ms, max 355.28 ms, 5 samples; Intel(R) Xeon(R) 6975P-C"
          },
          {
            "name": "render/mandelbrot/normal/1-thread",
            "value": 98.54,
            "range": "± 0.34",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 1 threads; min 98.29 ms, max 99.25 ms, 11 samples; Intel(R) Xeon(R) 6975P-C"
          },
          {
            "name": "render/mandelbrot/normal/full-res",
            "value": 532.51,
            "range": "± 1.36",
            "unit": "ms",
            "extra": "4096x3280, 1500 iterations, 4 threads; min 532.41 ms, max 535.34 ms, 3 samples; Intel(R) Xeon(R) 6975P-C"
          },
          {
            "name": "render/deep-seahorse/normal",
            "value": 448.74,
            "range": "± 2.23",
            "unit": "ms",
            "extra": "320x256, 30000 iterations, 4 threads; min 445.12 ms, max 450.46 ms, 3 samples; Intel(R) Xeon(R) 6975P-C"
          },
          {
            "name": "render/misiurewicz-1e100/normal",
            "value": 100.17,
            "range": "± 1.52",
            "unit": "ms",
            "extra": "1024x820, 3000 iterations, 4 threads; min 98.23 ms, max 103.14 ms, 10 samples; Intel(R) Xeon(R) 6975P-C"
          },
          {
            "name": "encode/png/full-res",
            "value": 49.46,
            "range": "± 0.57",
            "unit": "ms",
            "extra": "4096x3280, 5369 KiB; min 49.17 ms, max 51.60 ms, 21 samples; Intel(R) Xeon(R) 6975P-C"
          },
          {
            "name": "downsample/lanczos3/full-res",
            "value": 75.28,
            "range": "± 0.78",
            "unit": "ms",
            "extra": "4096x3280 -> 2048x1640; min 74.33 ms, max 77.20 ms, 14 samples; Intel(R) Xeon(R) 6975P-C"
          },
          {
            "name": "auto-iterations/mini-mandelbrot",
            "value": 8.82,
            "range": "± 0.26",
            "unit": "ms",
            "extra": "1024x820 view, chose 96000 iterations; min 8.52 ms, max 9.73 ms, 50 samples; Intel(R) Xeon(R) 6975P-C"
          },
          {
            "name": "auto-iterations/deep-seahorse",
            "value": 88.27,
            "range": "± 0.43",
            "unit": "ms",
            "extra": "1024x820 view, chose 384000 iterations; min 87.79 ms, max 89.15 ms, 12 samples; Intel(R) Xeon(R) 6975P-C"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "noreply@anthropic.com",
            "name": "Claude",
            "username": "claude"
          },
          "committer": {
            "email": "marcostraverso2003@gmail.com",
            "name": "Marcos Traverso",
            "username": "mtraverso3"
          },
          "distinct": true,
          "id": "245a28e98a04a2482bdc7e0197953151b8f03506",
          "message": "Keep colors in place while zooming\n\nOne scale mapped every iteration count onto the palette, so a view whose\ncounts spread further than the last one's changed the color of every\npoint at once, by up to a third of the palette for a zoom of 1.5.\n\nColor bands may now change their scale at some counts. Where a view has\ntoo many bands, only those of its highest counts are squeezed, which are\ntoo fine to make out anyway. Where it has too few, they are stretched\nless often, and only from the counts on screen on.\n\nCo-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>",
          "timestamp": "2026-12-25T10:44:23-08:00",
          "tree_id": "5db7bb66884ffa092f7967bfad9e7281a74ef8e8",
          "url": "https://github.com/mtraverso3/mandelbrot/commit/245a28e98a04a2482bdc7e0197953151b8f03506"
        },
        "date": 1798224415139,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "render/mandelbrot/normal",
            "value": 35.9,
            "range": "± 4.64",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 35.30 ms, max 50.74 ms, 27 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/mandelbrot/flat",
            "value": 31.86,
            "range": "± 2.6",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 31.72 ms, max 41.08 ms, 31 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/mini-mandelbrot/normal",
            "value": 473.8,
            "range": "± 1.46",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 472.12 ms, max 476.28 ms, 5 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/mini-mandelbrot/flat",
            "value": 497.32,
            "range": "± 2.15",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 493.73 ms, max 499.97 ms, 5 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/spirals/normal",
            "value": 441.93,
            "range": "± 1.9",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 440.44 ms, max 445.82 ms, 5 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/quad-spiral/normal",
            "value": 302.61,
            "range": "± 4.06",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 301.80 ms, max 310.97 ms, 5 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/mandelbrot/normal/1-thread",
            "value": 84.23,
            "range": "± 0.3",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 1 threads; min 84.06 ms, max 85.04 ms, 12 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/mandelbrot/normal/full-res",
            "value": 457.79,
            "range": "± 3.33",
            "unit": "ms",
            "extra": "4096x3280, 1500 iterations, 4 threads; min 457.69 ms, max 464.81 ms, 3 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/deep-seahorse/normal",
            "value": 318.48,
            "range": "± 4.74",
            "unit": "ms",
            "extra": "320x256, 30000 iterations, 4 threads; min 315.09 ms, max 326.40 ms, 3 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/misiurewicz-1e100/normal",
            "value": 78.75,
            "range": "± 0.81",
            "unit": "ms",
            "extra": "1024x820, 3000 iterations, 4 threads; min 77.46 ms, max 80.65 ms, 13 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "encode/png/full-res",
            "value": 38.3,
            "range": "± 0.46",
            "unit": "ms",
            "extra": "4096x3280, 5369 KiB; min 38.18 ms, max 40.26 ms, 27 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "downsample/lanczos3/full-res",
            "value": 63.96,
            "range": "± 1.06",
            "unit": "ms",
            "extra": "4096x3280 -> 2048x1640; min 63.15 ms, max 67.50 ms, 16 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "auto-iterations/mini-mandelbrot",
            "value": 7.51,
            "range": "± 0.25",
            "unit": "ms",
            "extra": "1024x820 view, chose 96000 iterations; min 7.21 ms, max 8.23 ms, 50 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "auto-iterations/deep-seahorse",
            "value": 59.74,
            "range": "± 0.79",
            "unit": "ms",
            "extra": "1024x820 view, chose 384000 iterations; min 59.31 ms, max 62.79 ms, 17 samples; AMD EPYC 9V45 96-Core Processor"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "noreply@anthropic.com",
            "name": "Claude",
            "username": "claude"
          },
          "committer": {
            "email": "marcostraverso2003@gmail.com",
            "name": "Marcos Traverso",
            "username": "mtraverso3"
          },
          "distinct": true,
          "id": "f025ac165d1bac6998dd4ecc339de1f95c23630d",
          "message": "Make the viewer easier to use on phones\n\nThe menu opens at the bottom of phones and leaves the upper half of the\npicture in view, so color changes can be seen while making them. While it\nis closed, a button next to it zooms out or stops the auto zoom. Controls\nare larger on touchscreens.\n\nClicks, taps and the zoom keys glide to the new view instead of jumping.\nKeyboard shortcuts go on working after a click on a button, and errors can\nbe closed.\n\nCo-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>",
          "timestamp": "2026-12-25T15:23:22-08:00",
          "tree_id": "826a43c70104a5169ff910b95885456aeb86abad",
          "url": "https://github.com/mtraverso3/mandelbrot/commit/f025ac165d1bac6998dd4ecc339de1f95c23630d"
        },
        "date": 1798241136228,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "render/mandelbrot/normal",
            "value": 43.73,
            "range": "± 1.65",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 42.21 ms, max 49.84 ms, 23 samples; Intel(R) Xeon(R) 6975P-C"
          },
          {
            "name": "render/mandelbrot/flat",
            "value": 39.19,
            "range": "± 1.85",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 38.73 ms, max 44.47 ms, 25 samples; Intel(R) Xeon(R) 6975P-C"
          },
          {
            "name": "render/mini-mandelbrot/normal",
            "value": 554.37,
            "range": "± 1.66",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 550.85 ms, max 555.72 ms, 5 samples; Intel(R) Xeon(R) 6975P-C"
          },
          {
            "name": "render/mini-mandelbrot/flat",
            "value": 622.83,
            "range": "± 17.16",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 614.54 ms, max 657.10 ms, 5 samples; Intel(R) Xeon(R) 6975P-C"
          },
          {
            "name": "render/spirals/normal",
            "value": 517.57,
            "range": "± 1.57",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 515.07 ms, max 519.32 ms, 5 samples; Intel(R) Xeon(R) 6975P-C"
          },
          {
            "name": "render/quad-spiral/normal",
            "value": 355.25,
            "range": "± 1.23",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 353.05 ms, max 356.84 ms, 5 samples; Intel(R) Xeon(R) 6975P-C"
          },
          {
            "name": "render/mandelbrot/normal/1-thread",
            "value": 100.75,
            "range": "± 0.31",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 1 threads; min 100.60 ms, max 101.57 ms, 10 samples; Intel(R) Xeon(R) 6975P-C"
          },
          {
            "name": "render/mandelbrot/normal/full-res",
            "value": 535.18,
            "range": "± 1.49",
            "unit": "ms",
            "extra": "4096x3280, 1500 iterations, 4 threads; min 534.24 ms, max 537.77 ms, 3 samples; Intel(R) Xeon(R) 6975P-C"
          },
          {
            "name": "render/deep-seahorse/normal",
            "value": 451.89,
            "range": "± 2.22",
            "unit": "ms",
            "extra": "320x256, 30000 iterations, 4 threads; min 449.44 ms, max 454.87 ms, 3 samples; Intel(R) Xeon(R) 6975P-C"
          },
          {
            "name": "render/misiurewicz-1e100/normal",
            "value": 100.57,
            "range": "± 1.16",
            "unit": "ms",
            "extra": "1024x820, 3000 iterations, 4 threads; min 99.26 ms, max 103.89 ms, 10 samples; Intel(R) Xeon(R) 6975P-C"
          },
          {
            "name": "encode/png/full-res",
            "value": 49.78,
            "range": "± 0.64",
            "unit": "ms",
            "extra": "4096x3280, 5369 KiB; min 49.44 ms, max 52.30 ms, 21 samples; Intel(R) Xeon(R) 6975P-C"
          },
          {
            "name": "downsample/lanczos3/full-res",
            "value": 77.69,
            "range": "± 0.66",
            "unit": "ms",
            "extra": "4096x3280 -> 2048x1640; min 76.25 ms, max 78.96 ms, 13 samples; Intel(R) Xeon(R) 6975P-C"
          },
          {
            "name": "auto-iterations/mini-mandelbrot",
            "value": 9.07,
            "range": "± 0.25",
            "unit": "ms",
            "extra": "1024x820 view, chose 96000 iterations; min 8.67 ms, max 9.91 ms, 50 samples; Intel(R) Xeon(R) 6975P-C"
          },
          {
            "name": "auto-iterations/deep-seahorse",
            "value": 88.9,
            "range": "± 0.33",
            "unit": "ms",
            "extra": "1024x820 view, chose 384000 iterations; min 88.30 ms, max 89.37 ms, 12 samples; Intel(R) Xeon(R) 6975P-C"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "noreply@anthropic.com",
            "name": "Claude",
            "username": "claude"
          },
          "committer": {
            "email": "marcostraverso2003@gmail.com",
            "name": "Marcos Traverso",
            "username": "mtraverso3"
          },
          "distinct": true,
          "id": "1e35b18baa12181ca77380e7f9508d0d02216afa",
          "message": "Wait for the last zoom in the test of its colors\n\nCo-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>",
          "timestamp": "2026-12-25T16:03:52-08:00",
          "tree_id": "1845385d00d048baaca5bdba25a8c87065eef2d3",
          "url": "https://github.com/mtraverso3/mandelbrot/commit/1e35b18baa12181ca77380e7f9508d0d02216afa"
        },
        "date": 1798243592652,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "render/mandelbrot/normal",
            "value": 41.43,
            "range": "± 9.06",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 38.91 ms, max 76.28 ms, 23 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/mandelbrot/flat",
            "value": 30.71,
            "range": "± 1.15",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 29.95 ms, max 33.55 ms, 33 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/mini-mandelbrot/normal",
            "value": 383.74,
            "range": "± 7.16",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 378.42 ms, max 396.14 ms, 5 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/mini-mandelbrot/flat",
            "value": 287.94,
            "range": "± 4.78",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 282.86 ms, max 296.08 ms, 5 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/spirals/normal",
            "value": 430.07,
            "range": "± 21.29",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 427.30 ms, max 482.28 ms, 5 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/quad-spiral/normal",
            "value": 336.95,
            "range": "± 3.18",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 334.02 ms, max 343.50 ms, 5 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/mandelbrot/normal/1-thread",
            "value": 92.47,
            "range": "± 0.49",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 1 threads; min 92.27 ms, max 93.81 ms, 11 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/mandelbrot/normal/full-res",
            "value": 524.83,
            "range": "± 0.64",
            "unit": "ms",
            "extra": "4096x3280, 1500 iterations, 4 threads; min 523.98 ms, max 525.55 ms, 3 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/deep-seahorse/normal",
            "value": 403.72,
            "range": "± 2.21",
            "unit": "ms",
            "extra": "320x256, 30000 iterations, 4 threads; min 403.39 ms, max 408.23 ms, 3 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/misiurewicz-1e100/normal",
            "value": 112.3,
            "range": "± 1.85",
            "unit": "ms",
            "extra": "1024x820, 3000 iterations, 4 threads; min 112.03 ms, max 117.98 ms, 9 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "encode/png/full-res",
            "value": 46.31,
            "range": "± 0.64",
            "unit": "ms",
            "extra": "4096x3280, 5369 KiB; min 46.16 ms, max 48.91 ms, 22 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "downsample/lanczos3/full-res",
            "value": 85.09,
            "range": "± 1.61",
            "unit": "ms",
            "extra": "4096x3280 -> 2048x1640; min 83.02 ms, max 88.72 ms, 12 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "auto-iterations/mini-mandelbrot",
            "value": 10.42,
            "range": "± 0.28",
            "unit": "ms",
            "extra": "1024x820 view, chose 96000 iterations; min 10.01 ms, max 11.18 ms, 50 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "auto-iterations/deep-seahorse",
            "value": 88.59,
            "range": "± 0.88",
            "unit": "ms",
            "extra": "1024x820 view, chose 384000 iterations; min 88.08 ms, max 91.08 ms, 12 samples; AMD EPYC 9V74 80-Core Processor"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "noreply@anthropic.com",
            "name": "Claude",
            "username": "claude"
          },
          "committer": {
            "email": "marcostraverso2003@gmail.com",
            "name": "Marcos Traverso",
            "username": "mtraverso3"
          },
          "distinct": true,
          "id": "3462c745a2b020e81cfb4c2e3f6763f45c5f016e",
          "message": "Bring in detail gradually during auto zoom\n\nEvery doubling of the zoom replaced the whole picture with a sharper one,\nwhich showed as detail appearing at once. Keyframes now lie on top of the\nones before them as soon as they are ready, starting small in the center\nand fading out towards their edges, so detail grows outwards from there.\n\nClicking somewhere during a zoom keeps the keyframes already drawn instead\nof falling back to a blurrier one.\n\nCo-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>",
          "timestamp": "2026-12-25T16:16:48-08:00",
          "tree_id": "c3198a27c09d1a6ca49123e620e6c0551b1f9658",
          "url": "https://github.com/mtraverso3/mandelbrot/commit/3462c745a2b020e81cfb4c2e3f6763f45c5f016e"
        },
        "date": 1798244323290,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "render/mandelbrot/normal",
            "value": 29.41,
            "range": "± 2.05",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 27.69 ms, max 36.77 ms, 34 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/mandelbrot/flat",
            "value": 23.24,
            "range": "± 1.07",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 21.97 ms, max 26.14 ms, 43 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/mini-mandelbrot/normal",
            "value": 289.11,
            "range": "± 3.59",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 286.42 ms, max 296.61 ms, 5 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/mini-mandelbrot/flat",
            "value": 235.54,
            "range": "± 20.02",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 223.76 ms, max 280.29 ms, 5 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/spirals/normal",
            "value": 321.99,
            "range": "± 2.18",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 319.77 ms, max 326.43 ms, 5 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/quad-spiral/normal",
            "value": 253.36,
            "range": "± 1.58",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 252.79 ms, max 257.02 ms, 5 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/mandelbrot/normal/1-thread",
            "value": 70.72,
            "range": "± 1.56",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 1 threads; min 68.90 ms, max 76.20 ms, 15 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/mandelbrot/normal/full-res",
            "value": 364.9,
            "range": "± 5.55",
            "unit": "ms",
            "extra": "4096x3280, 1500 iterations, 4 threads; min 357.20 ms, max 370.74 ms, 3 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/deep-seahorse/normal",
            "value": 310.4,
            "range": "± 2.82",
            "unit": "ms",
            "extra": "320x256, 30000 iterations, 4 threads; min 306.98 ms, max 313.88 ms, 3 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "render/misiurewicz-1e100/normal",
            "value": 88.43,
            "range": "± 1.94",
            "unit": "ms",
            "extra": "1024x820, 3000 iterations, 4 threads; min 84.85 ms, max 90.81 ms, 12 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "encode/png/full-res",
            "value": 40.33,
            "range": "± 0.93",
            "unit": "ms",
            "extra": "4096x3280, 5369 KiB; min 39.16 ms, max 42.67 ms, 25 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "downsample/lanczos3/full-res",
            "value": 67.44,
            "range": "± 6.54",
            "unit": "ms",
            "extra": "4096x3280 -> 2048x1640; min 64.27 ms, max 91.16 ms, 15 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "auto-iterations/mini-mandelbrot",
            "value": 7.94,
            "range": "± 0.28",
            "unit": "ms",
            "extra": "1024x820 view, chose 96000 iterations; min 7.57 ms, max 8.82 ms, 50 samples; AMD EPYC 9V45 96-Core Processor"
          },
          {
            "name": "auto-iterations/deep-seahorse",
            "value": 65.07,
            "range": "± 1.01",
            "unit": "ms",
            "extra": "1024x820 view, chose 384000 iterations; min 64.35 ms, max 68.95 ms, 16 samples; AMD EPYC 9V45 96-Core Processor"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "noreply@anthropic.com",
            "name": "Claude",
            "username": "claude"
          },
          "committer": {
            "email": "marcostraverso2003@gmail.com",
            "name": "Marcos Traverso",
            "username": "mtraverso3"
          },
          "distinct": true,
          "id": "6089dcb8a747e6b70e0479510ecb84f50b15d33f",
          "message": "Leave no blank edges when zooming out fast\n\nThe picture zoomed out faster than new frames arrived, which showed black\naround the last one. It now goes only as far as the frames cover, and\ngoes on when the next one lands. Frames also show more around the view\nthe faster it zooms out, so it seldom has to wait.\n\nCo-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>",
          "timestamp": "2026-12-25T16:21:51-08:00",
          "tree_id": "7137eae3de8aa9e36a81e898792f654472e1fce3",
          "url": "https://github.com/mtraverso3/mandelbrot/commit/6089dcb8a747e6b70e0479510ecb84f50b15d33f"
        },
        "date": 1798244615961,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "render/mandelbrot/normal",
            "value": 47.58,
            "range": "± 4.04",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 45.86 ms, max 62.67 ms, 21 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mandelbrot/flat",
            "value": 36.15,
            "range": "± 0.67",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 35.25 ms, max 37.86 ms, 28 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mini-mandelbrot/normal",
            "value": 457.56,
            "range": "± 13.59",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 443.15 ms, max 475.51 ms, 5 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mini-mandelbrot/flat",
            "value": 347.45,
            "range": "± 32.03",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 328.17 ms, max 416.90 ms, 5 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/spirals/normal",
            "value": 502.15,
            "range": "± 6.18",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 493.03 ms, max 511.66 ms, 5 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/quad-spiral/normal",
            "value": 400.07,
            "range": "± 5.27",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 391.98 ms, max 404.24 ms, 5 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mandelbrot/normal/1-thread",
            "value": 111.81,
            "range": "± 0.33",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 1 threads; min 111.61 ms, max 112.71 ms, 9 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mandelbrot/normal/full-res",
            "value": 622.21,
            "range": "± 3.4",
            "unit": "ms",
            "extra": "4096x3280, 1500 iterations, 4 threads; min 622.04 ms, max 629.33 ms, 3 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/deep-seahorse/normal",
            "value": 494.53,
            "range": "± 0.78",
            "unit": "ms",
            "extra": "320x256, 30000 iterations, 4 threads; min 493.11 ms, max 494.95 ms, 3 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/misiurewicz-1e100/normal",
            "value": 133.28,
            "range": "± 1.48",
            "unit": "ms",
            "extra": "1024x820, 3000 iterations, 4 threads; min 133.10 ms, max 137.26 ms, 8 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "encode/png/full-res",
            "value": 55.09,
            "range": "± 0.72",
            "unit": "ms",
            "extra": "4096x3280, 5369 KiB; min 54.99 ms, max 57.79 ms, 19 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "downsample/lanczos3/full-res",
            "value": 102.73,
            "range": "± 1.36",
            "unit": "ms",
            "extra": "4096x3280 -> 2048x1640; min 101.86 ms, max 106.58 ms, 10 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "auto-iterations/mini-mandelbrot",
            "value": 12.1,
            "range": "± 0.29",
            "unit": "ms",
            "extra": "1024x820 view, chose 96000 iterations; min 11.74 ms, max 13.19 ms, 50 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "auto-iterations/deep-seahorse",
            "value": 120.33,
            "range": "± 0.89",
            "unit": "ms",
            "extra": "1024x820 view, chose 384000 iterations; min 119.65 ms, max 122.54 ms, 9 samples; AMD EPYC 7763 64-Core Processor"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "noreply@anthropic.com",
            "name": "Claude",
            "username": "claude"
          },
          "committer": {
            "email": "marcostraverso2003@gmail.com",
            "name": "Marcos Traverso",
            "username": "mtraverso3"
          },
          "distinct": true,
          "id": "5bf2114ea1684eff42269ae622d35916d1a35397",
          "message": "Do less while the view moves and rests\n\nWhile the view moves, new frames are only rendered where they would show\nmore than the ones there are: sharper detail, or what lies past their\nedges. Frames hidden below another are no longer drawn.\n\nSmoothing a still view goes on for about 5 seconds at most, where slow\ndevices could take minutes. The Julia preview only runs while something\nchanges, and moving colors take no more than about 60 steps a second.\n\nCo-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>",
          "timestamp": "2026-12-25T16:36:35-08:00",
          "tree_id": "9c73623efef299036997d13107a0a1ca5b5eb4c9",
          "url": "https://github.com/mtraverso3/mandelbrot/commit/5bf2114ea1684eff42269ae622d35916d1a35397"
        },
        "date": 1798245525457,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "render/mandelbrot/normal",
            "value": 48.2,
            "range": "± 5.29",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 45.85 ms, max 65.51 ms, 20 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mandelbrot/flat",
            "value": 36.97,
            "range": "± 1.02",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 35.69 ms, max 39.23 ms, 27 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mini-mandelbrot/normal",
            "value": 447.94,
            "range": "± 3.29",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 445.28 ms, max 453.04 ms, 5 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mini-mandelbrot/flat",
            "value": 328.52,
            "range": "± 7.2",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 325.20 ms, max 344.49 ms, 5 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/spirals/normal",
            "value": 501.75,
            "range": "± 28.88",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 495.11 ms, max 572.35 ms, 5 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/quad-spiral/normal",
            "value": 402.43,
            "range": "± 6.53",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 391.10 ms, max 409.92 ms, 5 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mandelbrot/normal/1-thread",
            "value": 112.72,
            "range": "± 0.5",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 1 threads; min 112.63 ms, max 113.90 ms, 9 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mandelbrot/normal/full-res",
            "value": 622.42,
            "range": "± 2.28",
            "unit": "ms",
            "extra": "4096x3280, 1500 iterations, 4 threads; min 618.08 ms, max 623.28 ms, 3 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/deep-seahorse/normal",
            "value": 493.76,
            "range": "± 0.9",
            "unit": "ms",
            "extra": "320x256, 30000 iterations, 4 threads; min 493.44 ms, max 495.49 ms, 3 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/misiurewicz-1e100/normal",
            "value": 133.36,
            "range": "± 1.44",
            "unit": "ms",
            "extra": "1024x820, 3000 iterations, 4 threads; min 132.93 ms, max 137.57 ms, 8 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "encode/png/full-res",
            "value": 54.8,
            "range": "± 0.93",
            "unit": "ms",
            "extra": "4096x3280, 5369 KiB; min 54.64 ms, max 57.99 ms, 19 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "downsample/lanczos3/full-res",
            "value": 102.15,
            "range": "± 1.18",
            "unit": "ms",
            "extra": "4096x3280 -> 2048x1640; min 100.67 ms, max 104.51 ms, 10 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "auto-iterations/mini-mandelbrot",
            "value": 12.21,
            "range": "± 0.29",
            "unit": "ms",
            "extra": "1024x820 view, chose 96000 iterations; min 11.79 ms, max 12.85 ms, 50 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "auto-iterations/deep-seahorse",
            "value": 119.35,
            "range": "± 0.52",
            "unit": "ms",
            "extra": "1024x820 view, chose 384000 iterations; min 118.84 ms, max 120.52 ms, 9 samples; AMD EPYC 7763 64-Core Processor"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "noreply@anthropic.com",
            "name": "Claude",
            "username": "claude"
          },
          "committer": {
            "email": "marcostraverso2003@gmail.com",
            "name": "Marcos Traverso",
            "username": "mtraverso3"
          },
          "distinct": true,
          "id": "70ccbf824965e7d15574496e8f0722389a6adbe4",
          "message": "Bring back whole-picture swaps in auto zoom on phones\n\nOn iPhones, the keyframes that auto zoom lays on top of each other show as\nhalf-faded pictures. On touchscreens, a keyframe only shows once it fills\nthe view again, fading in over the last one.\n\nCo-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>",
          "timestamp": "2026-12-25T16:55:25-08:00",
          "tree_id": "0a7f68b8c2da7d972d597ffe813e92239bd30d33",
          "url": "https://github.com/mtraverso3/mandelbrot/commit/70ccbf824965e7d15574496e8f0722389a6adbe4"
        },
        "date": 1798246650007,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "render/mandelbrot/normal",
            "value": 48.4,
            "range": "± 3.81",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 46.51 ms, max 60.79 ms, 21 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mandelbrot/flat",
            "value": 38.07,
            "range": "± 5.43",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 35.39 ms, max 50.80 ms, 25 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mini-mandelbrot/normal",
            "value": 452.35,
            "range": "± 5.08",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 441.81 ms, max 454.16 ms, 5 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mini-mandelbrot/flat",
            "value": 325.79,
            "range": "± 5.38",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 323.89 ms, max 338.61 ms, 5 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/spirals/normal",
            "value": 497.04,
            "range": "± 4.73",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 492.77 ms, max 506.28 ms, 5 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/quad-spiral/normal",
            "value": 392.54,
            "range": "± 0.26",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 392.05 ms, max 392.71 ms, 5 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mandelbrot/normal/1-thread",
            "value": 111.65,
            "range": "± 0.44",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 1 threads; min 111.53 ms, max 112.87 ms, 9 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mandelbrot/normal/full-res",
            "value": 621.56,
            "range": "± 2.15",
            "unit": "ms",
            "extra": "4096x3280, 1500 iterations, 4 threads; min 617.22 ms, max 621.99 ms, 3 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/deep-seahorse/normal",
            "value": 493.03,
            "range": "± 0.69",
            "unit": "ms",
            "extra": "320x256, 30000 iterations, 4 threads; min 492.65 ms, max 494.27 ms, 3 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/misiurewicz-1e100/normal",
            "value": 135.37,
            "range": "± 2.28",
            "unit": "ms",
            "extra": "1024x820, 3000 iterations, 4 threads; min 132.95 ms, max 139.10 ms, 8 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "encode/png/full-res",
            "value": 55.15,
            "range": "± 0.93",
            "unit": "ms",
            "extra": "4096x3280, 5369 KiB; min 54.92 ms, max 58.79 ms, 19 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "downsample/lanczos3/full-res",
            "value": 103.93,
            "range": "± 1.95",
            "unit": "ms",
            "extra": "4096x3280 -> 2048x1640; min 101.06 ms, max 107.13 ms, 10 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "auto-iterations/mini-mandelbrot",
            "value": 12.05,
            "range": "± 0.51",
            "unit": "ms",
            "extra": "1024x820 view, chose 96000 iterations; min 11.76 ms, max 14.31 ms, 50 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "auto-iterations/deep-seahorse",
            "value": 120.38,
            "range": "± 0.68",
            "unit": "ms",
            "extra": "1024x820 view, chose 384000 iterations; min 119.37 ms, max 121.84 ms, 9 samples; AMD EPYC 7763 64-Core Processor"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "noreply@anthropic.com",
            "name": "Claude",
            "username": "claude"
          },
          "committer": {
            "email": "marcostraverso2003@gmail.com",
            "name": "Marcos Traverso",
            "username": "mtraverso3"
          },
          "distinct": true,
          "id": "324cff14b70a76385ebb849272f392b945ad8ee5",
          "message": "Skip more iterations in deep views on the CPU\n\nBlocks of iterations now keep their quadratic term, so they stay valid\nmuch further from the reference orbit and points take fewer single steps.\nThe skips are also set to be more precise than before.\n\nOnly for the Mandelbrot set: folds have no such term. The GPU keeps using\nthe linear table, which is built only when it is needed.\n\nCo-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>",
          "timestamp": "2026-12-25T17:10:17-08:00",
          "tree_id": "6f4cc1e99d6560f8d9042a53bf31902ae542438a",
          "url": "https://github.com/mtraverso3/mandelbrot/commit/324cff14b70a76385ebb849272f392b945ad8ee5"
        },
        "date": 1798247561941,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "render/mandelbrot/normal",
            "value": 40.92,
            "range": "± 3.85",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 39.55 ms, max 53.11 ms, 24 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/mandelbrot/flat",
            "value": 31.57,
            "range": "± 1",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 29.86 ms, max 33.03 ms, 32 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/mini-mandelbrot/normal",
            "value": 406.58,
            "range": "± 20.51",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 388.84 ms, max 440.35 ms, 5 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/mini-mandelbrot/flat",
            "value": 286.39,
            "range": "± 4.3",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 282.14 ms, max 294.14 ms, 5 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/spirals/normal",
            "value": 427.67,
            "range": "± 3.32",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 423.17 ms, max 430.99 ms, 5 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/quad-spiral/normal",
            "value": 337.01,
            "range": "± 2.66",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 335.11 ms, max 342.62 ms, 5 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/mandelbrot/normal/1-thread",
            "value": 92.56,
            "range": "± 0.21",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 1 threads; min 92.47 ms, max 93.12 ms, 11 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/mandelbrot/normal/full-res",
            "value": 505,
            "range": "± 10.13",
            "unit": "ms",
            "extra": "4096x3280, 1500 iterations, 4 threads; min 502.03 ms, max 524.85 ms, 3 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/deep-seahorse/normal",
            "value": 175.51,
            "range": "± 4.58",
            "unit": "ms",
            "extra": "320x256, 30000 iterations, 4 threads; min 175.31 ms, max 185.14 ms, 3 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/misiurewicz-1e100/normal",
            "value": 79.77,
            "range": "± 1.13",
            "unit": "ms",
            "extra": "1024x820, 3000 iterations, 4 threads; min 77.97 ms, max 81.00 ms, 13 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "encode/png/full-res",
            "value": 46.98,
            "range": "± 0.66",
            "unit": "ms",
            "extra": "4096x3280, 5369 KiB; min 46.88 ms, max 49.45 ms, 22 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "downsample/lanczos3/full-res",
            "value": 85.45,
            "range": "± 0.97",
            "unit": "ms",
            "extra": "4096x3280 -> 2048x1640; min 84.25 ms, max 87.47 ms, 12 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "auto-iterations/mini-mandelbrot",
            "value": 10.4,
            "range": "± 0.3",
            "unit": "ms",
            "extra": "1024x820 view, chose 96000 iterations; min 10.00 ms, max 11.43 ms, 50 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "auto-iterations/deep-seahorse",
            "value": 47.79,
            "range": "± 0.36",
            "unit": "ms",
            "extra": "1024x820 view, chose 384000 iterations; min 47.46 ms, max 49.14 ms, 21 samples; AMD EPYC 9V74 80-Core Processor"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "noreply@anthropic.com",
            "name": "Claude",
            "username": "claude"
          },
          "committer": {
            "email": "marcostraverso2003@gmail.com",
            "name": "Marcos Traverso",
            "username": "mtraverso3"
          },
          "distinct": true,
          "id": "ca33c82f4ac3a736e7d3c996bc84dc58c9fc7ef9",
          "message": "Weigh anti-aliasing points by their distance to the set\n\nAn even average of points close to the set is gray, as their colors run\nthrough the whole palette within a pixel. Points in the open now count\nmost, which brings out the shapes they lie in without changing the\npalette.\n\nCo-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>",
          "timestamp": "2026-12-25T23:44:26-08:00",
          "tree_id": "e88e39b0182d0c4c61fd67d7e6c51cb437bb06f9",
          "url": "https://github.com/mtraverso3/mandelbrot/commit/ca33c82f4ac3a736e7d3c996bc84dc58c9fc7ef9"
        },
        "date": 1798271215856,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "render/mandelbrot/normal",
            "value": 47.61,
            "range": "± 2.43",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 45.60 ms, max 56.33 ms, 21 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mandelbrot/flat",
            "value": 37.66,
            "range": "± 2.96",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 34.90 ms, max 50.87 ms, 27 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mini-mandelbrot/normal",
            "value": 454.15,
            "range": "± 5.07",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 449.09 ms, max 464.50 ms, 5 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mini-mandelbrot/flat",
            "value": 330.02,
            "range": "± 32.02",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 324.02 ms, max 408.47 ms, 5 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/spirals/normal",
            "value": 507.8,
            "range": "± 41.9",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 494.23 ms, max 603.22 ms, 5 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/quad-spiral/normal",
            "value": 400.52,
            "range": "± 30.14",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 394.96 ms, max 474.39 ms, 5 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mandelbrot/normal/1-thread",
            "value": 111.72,
            "range": "± 0.34",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 1 threads; min 111.38 ms, max 112.54 ms, 9 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/mandelbrot/normal/full-res",
            "value": 617.12,
            "range": "± 8.25",
            "unit": "ms",
            "extra": "4096x3280, 1500 iterations, 4 threads; min 602.22 ms, max 621.48 ms, 3 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/deep-seahorse/normal",
            "value": 221.4,
            "range": "± 2.04",
            "unit": "ms",
            "extra": "320x256, 30000 iterations, 4 threads; min 220.48 ms, max 225.20 ms, 3 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "render/misiurewicz-1e100/normal",
            "value": 96.65,
            "range": "± 1.36",
            "unit": "ms",
            "extra": "1024x820, 3000 iterations, 4 threads; min 93.28 ms, max 97.65 ms, 11 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "encode/png/full-res",
            "value": 57.68,
            "range": "± 0.94",
            "unit": "ms",
            "extra": "4096x3280, 5369 KiB; min 56.97 ms, max 60.99 ms, 18 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "downsample/lanczos3/full-res",
            "value": 105.99,
            "range": "± 0.73",
            "unit": "ms",
            "extra": "4096x3280 -> 2048x1640; min 104.51 ms, max 107.06 ms, 10 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "auto-iterations/mini-mandelbrot",
            "value": 12.13,
            "range": "± 0.33",
            "unit": "ms",
            "extra": "1024x820 view, chose 96000 iterations; min 11.63 ms, max 13.49 ms, 50 samples; AMD EPYC 7763 64-Core Processor"
          },
          {
            "name": "auto-iterations/deep-seahorse",
            "value": 65.82,
            "range": "± 0.66",
            "unit": "ms",
            "extra": "1024x820 view, chose 384000 iterations; min 65.41 ms, max 68.34 ms, 16 samples; AMD EPYC 7763 64-Core Processor"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "noreply@anthropic.com",
            "name": "Claude",
            "username": "claude"
          },
          "committer": {
            "email": "marcostraverso2003@gmail.com",
            "name": "Marcos Traverso",
            "username": "mtraverso3"
          },
          "distinct": true,
          "id": "ddbf24b6bde5736a73734d6a0bdaa0797d6fbf27",
          "message": "Read frames back from the GPU in Safari\n\nSafari copies the canvas without waiting for the GPU, so strips of moving\nframes could come out blank or out of date.\n\nCo-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>",
          "timestamp": "2026-12-26T13:28:25-08:00",
          "tree_id": "909b69d77226adc95e2e1487c48fee46f77e6ae3",
          "url": "https://github.com/mtraverso3/mandelbrot/commit/ddbf24b6bde5736a73734d6a0bdaa0797d6fbf27"
        },
        "date": 1798320620430,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "render/mandelbrot/normal",
            "value": 35.33,
            "range": "± 3.01",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 33.20 ms, max 43.83 ms, 28 samples; Intel(R) Xeon(R) 6975P-C"
          },
          {
            "name": "render/mandelbrot/flat",
            "value": 26.88,
            "range": "± 4.02",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 25.30 ms, max 36.89 ms, 35 samples; Intel(R) Xeon(R) 6975P-C"
          },
          {
            "name": "render/mini-mandelbrot/normal",
            "value": 329.77,
            "range": "± 3.33",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 326.89 ms, max 335.65 ms, 5 samples; Intel(R) Xeon(R) 6975P-C"
          },
          {
            "name": "render/mini-mandelbrot/flat",
            "value": 247.86,
            "range": "± 4.68",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 247.70 ms, max 259.69 ms, 5 samples; Intel(R) Xeon(R) 6975P-C"
          },
          {
            "name": "render/spirals/normal",
            "value": 368.97,
            "range": "± 6.2",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 366.77 ms, max 384.08 ms, 5 samples; Intel(R) Xeon(R) 6975P-C"
          },
          {
            "name": "render/quad-spiral/normal",
            "value": 295.29,
            "range": "± 1.31",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 292.54 ms, max 296.52 ms, 5 samples; Intel(R) Xeon(R) 6975P-C"
          },
          {
            "name": "render/mandelbrot/normal/1-thread",
            "value": 79.84,
            "range": "± 0.39",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 1 threads; min 79.72 ms, max 81.05 ms, 13 samples; Intel(R) Xeon(R) 6975P-C"
          },
          {
            "name": "render/mandelbrot/normal/full-res",
            "value": 432.89,
            "range": "± 3.89",
            "unit": "ms",
            "extra": "4096x3280, 1500 iterations, 4 threads; min 430.84 ms, max 439.92 ms, 3 samples; Intel(R) Xeon(R) 6975P-C"
          },
          {
            "name": "render/deep-seahorse/normal",
            "value": 179.57,
            "range": "± 0.49",
            "unit": "ms",
            "extra": "320x256, 30000 iterations, 4 threads; min 179.08 ms, max 180.27 ms, 3 samples; Intel(R) Xeon(R) 6975P-C"
          },
          {
            "name": "render/misiurewicz-1e100/normal",
            "value": 72.48,
            "range": "± 0.76",
            "unit": "ms",
            "extra": "1024x820, 3000 iterations, 4 threads; min 71.36 ms, max 74.42 ms, 14 samples; Intel(R) Xeon(R) 6975P-C"
          },
          {
            "name": "encode/png/full-res",
            "value": 49.15,
            "range": "± 0.74",
            "unit": "ms",
            "extra": "4096x3280, 5369 KiB; min 48.98 ms, max 51.77 ms, 21 samples; Intel(R) Xeon(R) 6975P-C"
          },
          {
            "name": "downsample/lanczos3/full-res",
            "value": 75.7,
            "range": "± 0.89",
            "unit": "ms",
            "extra": "4096x3280 -> 2048x1640; min 74.54 ms, max 77.76 ms, 14 samples; Intel(R) Xeon(R) 6975P-C"
          },
          {
            "name": "auto-iterations/mini-mandelbrot",
            "value": 9.03,
            "range": "± 0.3",
            "unit": "ms",
            "extra": "1024x820 view, chose 96000 iterations; min 8.60 ms, max 9.94 ms, 50 samples; Intel(R) Xeon(R) 6975P-C"
          },
          {
            "name": "auto-iterations/deep-seahorse",
            "value": 48.76,
            "range": "± 0.92",
            "unit": "ms",
            "extra": "1024x820 view, chose 384000 iterations; min 48.29 ms, max 51.98 ms, 21 samples; Intel(R) Xeon(R) 6975P-C"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "noreply@anthropic.com",
            "name": "Claude",
            "username": "claude"
          },
          "committer": {
            "email": "marcostraverso2003@gmail.com",
            "name": "Marcos Traverso",
            "username": "mtraverso3"
          },
          "distinct": true,
          "id": "a3837fa8467174f1fbdd05beddbcf992bca7ec2c",
          "message": "Skip more iterations in deep views on the GPU\n\nThe shaders now use the skips with a quadratic term that the CPU has, so\nboth share one table. Bends too large for f32, past points close to zero,\nfall back to a linear skip.\n\nVery small products no longer cut the reach of skips past such points, and\noffsets below f64's plain range keep their quadratic term there.\n\nCo-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>",
          "timestamp": "2026-12-29T08:14:09-08:00",
          "tree_id": "c89cce379677ab51b9e5f8b511aa8951aeed739c",
          "url": "https://github.com/mtraverso3/mandelbrot/commit/a3837fa8467174f1fbdd05beddbcf992bca7ec2c"
        },
        "date": 1798560987026,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "render/mandelbrot/normal",
            "value": 40.12,
            "range": "± 4.22",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 38.88 ms, max 53.86 ms, 24 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/mandelbrot/flat",
            "value": 31.53,
            "range": "± 0.94",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 30.00 ms, max 33.89 ms, 32 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/mini-mandelbrot/normal",
            "value": 391.85,
            "range": "± 3.48",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 385.66 ms, max 394.93 ms, 5 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/mini-mandelbrot/flat",
            "value": 291.3,
            "range": "± 5.83",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 284.66 ms, max 302.37 ms, 5 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/spirals/normal",
            "value": 436.93,
            "range": "± 21.12",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 425.85 ms, max 483.29 ms, 5 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/quad-spiral/normal",
            "value": 335.94,
            "range": "± 2.33",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 333.06 ms, max 340.32 ms, 5 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/mandelbrot/normal/1-thread",
            "value": 92.61,
            "range": "± 0.33",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 1 threads; min 92.27 ms, max 93.33 ms, 11 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/mandelbrot/normal/full-res",
            "value": 524.47,
            "range": "± 0.11",
            "unit": "ms",
            "extra": "4096x3280, 1500 iterations, 4 threads; min 524.34 ms, max 524.62 ms, 3 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/deep-seahorse/normal",
            "value": 176.51,
            "range": "± 1.5",
            "unit": "ms",
            "extra": "320x256, 30000 iterations, 4 threads; min 175.78 ms, max 179.27 ms, 3 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/misiurewicz-1e100/normal",
            "value": 79.78,
            "range": "± 1",
            "unit": "ms",
            "extra": "1024x820, 3000 iterations, 4 threads; min 78.31 ms, max 81.56 ms, 13 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "encode/png/full-res",
            "value": 46.39,
            "range": "± 0.65",
            "unit": "ms",
            "extra": "4096x3280, 5369 KiB; min 46.22 ms, max 48.48 ms, 22 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "downsample/lanczos3/full-res",
            "value": 84.71,
            "range": "± 1.41",
            "unit": "ms",
            "extra": "4096x3280 -> 2048x1640; min 83.51 ms, max 88.37 ms, 12 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "auto-iterations/mini-mandelbrot",
            "value": 10.33,
            "range": "± 0.45",
            "unit": "ms",
            "extra": "1024x820 view, chose 96000 iterations; min 9.93 ms, max 12.36 ms, 50 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "auto-iterations/deep-seahorse",
            "value": 47.85,
            "range": "± 0.52",
            "unit": "ms",
            "extra": "1024x820 view, chose 384000 iterations; min 47.58 ms, max 50.01 ms, 21 samples; AMD EPYC 9V74 80-Core Processor"
          }
        ]
      },
      {
        "commit": {
          "author": {
            "email": "noreply@anthropic.com",
            "name": "Claude",
            "username": "claude"
          },
          "committer": {
            "email": "marcostraverso2003@gmail.com",
            "name": "Marcos Traverso",
            "username": "mtraverso3"
          },
          "distinct": true,
          "id": "d8834a2ba25660d17f14d2bff0b369b32aeb48ce",
          "message": "Keep the view centered on phones\n\nThe open menu covered the middle of the picture, which now moves up into the\nspace above it. Pinching the menu zoomed the whole page with no way back. Auto\nzoom left targets near an edge off center, and flights then ended with a jump.\nThe canvas also follows size changes that the window does not report.\n\nCo-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>",
          "timestamp": "2026-12-29T08:25:13-08:00",
          "tree_id": "a08045e7dadcaed1c035286e61051bdde72ecc40",
          "url": "https://github.com/mtraverso3/mandelbrot/commit/d8834a2ba25660d17f14d2bff0b369b32aeb48ce"
        },
        "date": 1798561623146,
        "tool": "customSmallerIsBetter",
        "benches": [
          {
            "name": "render/mandelbrot/normal",
            "value": 40.99,
            "range": "± 3.19",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 39.39 ms, max 51.93 ms, 24 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/mandelbrot/flat",
            "value": 30.91,
            "range": "± 0.74",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 30.10 ms, max 33.39 ms, 33 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/mini-mandelbrot/normal",
            "value": 388.48,
            "range": "± 3.27",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 385.96 ms, max 394.52 ms, 5 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/mini-mandelbrot/flat",
            "value": 281.7,
            "range": "± 3.66",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 278.60 ms, max 289.50 ms, 5 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/spirals/normal",
            "value": 437.96,
            "range": "± 19.01",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 425.59 ms, max 478.07 ms, 5 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/quad-spiral/normal",
            "value": 338.07,
            "range": "± 1.4",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 4 threads; min 337.74 ms, max 340.78 ms, 5 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/mandelbrot/normal/1-thread",
            "value": 93.01,
            "range": "± 1.61",
            "unit": "ms",
            "extra": "1024x820, 1500 iterations, 1 threads; min 92.95 ms, max 98.42 ms, 11 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/mandelbrot/normal/full-res",
            "value": 522.76,
            "range": "± 11.05",
            "unit": "ms",
            "extra": "4096x3280, 1500 iterations, 4 threads; min 500.30 ms, max 524.59 ms, 3 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/deep-seahorse/normal",
            "value": 176.74,
            "range": "± 1.33",
            "unit": "ms",
            "extra": "320x256, 30000 iterations, 4 threads; min 175.01 ms, max 178.27 ms, 3 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "render/misiurewicz-1e100/normal",
            "value": 78.89,
            "range": "± 1.25",
            "unit": "ms",
            "extra": "1024x820, 3000 iterations, 4 threads; min 78.00 ms, max 82.66 ms, 13 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "encode/png/full-res",
            "value": 46.97,
            "range": "± 0.78",
            "unit": "ms",
            "extra": "4096x3280, 5369 KiB; min 46.68 ms, max 49.36 ms, 22 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "downsample/lanczos3/full-res",
            "value": 85.25,
            "range": "± 0.98",
            "unit": "ms",
            "extra": "4096x3280 -> 2048x1640; min 83.60 ms, max 87.37 ms, 12 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "auto-iterations/mini-mandelbrot",
            "value": 10.34,
            "range": "± 0.33",
            "unit": "ms",
            "extra": "1024x820 view, chose 96000 iterations; min 10.05 ms, max 11.63 ms, 50 samples; AMD EPYC 9V74 80-Core Processor"
          },
          {
            "name": "auto-iterations/deep-seahorse",
            "value": 47.87,
            "range": "± 0.42",
            "unit": "ms",
            "extra": "1024x820 view, chose 384000 iterations; min 47.60 ms, max 49.16 ms, 21 samples; AMD EPYC 9V74 80-Core Processor"
          }
        ]
      }
    ]
  }
}