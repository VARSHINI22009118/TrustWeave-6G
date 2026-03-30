# test_pipeline.py
import sys
sys.path.append(".")

from backend.models.model_registry import registry
registry.initialize()

from backend.pipeline.pipeline_runner import runner

# Run first 500 records only for testing
summary = runner.run_from_csv(limit=500, batch_size=100)

print("\n=== PIPELINE TEST COMPLETE ===")
print(summary)