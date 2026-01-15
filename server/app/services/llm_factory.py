"""
LLM Service Factory - Abstract interface and concrete implementations for LLM providers.

This module implements the Strategy pattern for different LLM providers,
allowing the GraphRAG Engine to switch between OpenAI and Google Gemini.
"""

import os
import json
from abc import ABC, abstractmethod
from typing import Dict, Any, Optional
from loguru import logger

import google.generativeai as genai
from openai import OpenAI

from ..core.config import settings


class LLMInterface(ABC):
    """Abstract interface for LLM services."""
    
    @abstractmethod
    def generate_text(self, prompt: str, system_instruction: str = None) -> str:
        """
        Generate text response from the LLM.
        
        Args:
            prompt: The user prompt
            system_instruction: Optional system instruction/prompt
            
        Returns:
            Generated text response
        """
        pass

    @abstractmethod
    def generate_json(self, prompt: str, system_instruction: str = None, schema: dict = None) -> dict:
        """
        Generate JSON response from the LLM.
        
        Args:
            prompt: The user prompt
            system_instruction: Optional system instruction/prompt
            schema: Optional schema to guide JSON generation
            
        Returns:
            Generated JSON response as a dictionary
        """
        pass


class OpenAIService(LLMInterface):
    """OpenAI service implementation."""
    
    def __init__(self):
        api_key = settings.openai_api_key or os.getenv("OPENAI_API_KEY")
        if not api_key:
            raise ValueError("OPENAI_API_KEY environment variable is required")
        
        self.client = OpenAI(api_key=api_key)
        self.model = "gpt-4o"  # Using GPT-4o for balance of performance and cost
    
    def generate_text(self, prompt: str, system_instruction: str = None) -> str:
        """Generate text using OpenAI."""
        try:
            messages = []
            
            if system_instruction:
                messages.append({"role": "system", "content": system_instruction})
            
            messages.append({"role": "user", "content": prompt})
            
            response = self.client.chat.completions.create(
                model=self.model,
                messages=messages,
                temperature=0.7,
                max_tokens=2048
            )
            
            return response.choices[0].message.content
        except Exception as e:
            logger.error(f"Error generating text with OpenAI: {str(e)}")
            raise

    def generate_json(self, prompt: str, system_instruction: str = None, schema: dict = None) -> dict:
        """Generate JSON using OpenAI with JSON mode."""
        try:
            messages = []
            
            if system_instruction:
                messages.append({"role": "system", "content": system_instruction})
            
            messages.append({"role": "user", "content": prompt})
            
            response = self.client.chat.completions.create(
                model=self.model,
                messages=messages,
                temperature=0.3,  # Lower temperature for more consistent JSON
                max_tokens=2048,
                response_format={"type": "json_object"}  # Force JSON output
            )
            
            content = response.choices[0].message.content
            return json.loads(content)
        except Exception as e:
            logger.error(f"Error generating JSON with OpenAI: {str(e)}")
            raise


class GeminiService(LLMInterface):
    """Google Gemini service implementation."""
    
    def __init__(self):
        api_key = settings.gemini_api_key or os.getenv("GEMINI_API_KEY")
        if not api_key:
            raise ValueError("GEMINI_API_KEY environment variable is required")
        
        genai.configure(api_key=api_key)
        
        # Use different models for different tasks
        self.text_model = genai.GenerativeModel(
            model_name="gemini-1.5-flash",
            safety_settings={
                "HARM_CATEGORY_HARASSMENT": "BLOCK_NONE",
                "HARM_CATEGORY_HATE_SPEECH": "BLOCK_NONE", 
                "HARM_CATEGORY_SEXUALLY_EXPLICIT": "BLOCK_NONE",
                "HARM_CATEGORY_DANGEROUS_CONTENT": "BLOCK_NONE"
            }
        )
        
        self.json_model = genai.GenerativeModel(
            model_name="gemini-1.5-flash",
            safety_settings={
                "HARM_CATEGORY_HARASSMENT": "BLOCK_NONE",
                "HARM_CATEGORY_HATE_SPEECH": "BLOCK_NONE", 
                "HARM_CATEGORY_SEXUALLY_EXPLICIT": "BLOCK_NONE",
                "HARM_CATEGORY_DANGEROUS_CONTENT": "BLOCK_NONE"
            }
        )
    
    def generate_text(self, prompt: str, system_instruction: str = None) -> str:
        """Generate text using Google Gemini."""
        try:
            # Combine system instruction with prompt if provided
            full_prompt = prompt
            if system_instruction:
                full_prompt = f"{system_instruction}\n\n{prompt}"
            
            # Use the flash model for text generation (faster and cheaper for general tasks)
            response = self.text_model.generate_content(
                full_prompt,
                generation_config={
                    "temperature": 0.7,
                    "max_output_tokens": 2048
                }
            )
            
            return response.text
        except Exception as e:
            logger.error(f"Error generating text with Gemini: {str(e)}")
            raise

    def generate_json(self, prompt: str, system_instruction: str = None, schema: dict = None) -> dict:
        """Generate JSON using Google Gemini with JSON response type."""
        try:
            # Configure the model to output JSON
            generation_config = {
                "response_mime_type": "application/json",
                "temperature": 0.3,  # Lower temperature for more consistent JSON
                "max_output_tokens": 2048
            }
            
            # Use the flash model for JSON generation (faster and available)
            model = genai.GenerativeModel(
                model_name="gemini-1.5-flash",
                generation_config=generation_config,
                safety_settings={
                    "HARM_CATEGORY_HARASSMENT": "BLOCK_NONE",
                    "HARM_CATEGORY_HATE_SPEECH": "BLOCK_NONE", 
                    "HARM_CATEGORY_SEXUALLY_EXPLICIT": "BLOCK_NONE",
                    "HARM_CATEGORY_DANGEROUS_CONTENT": "BLOCK_NONE"
                }
            )
            
            # Combine system instruction with prompt if provided
            full_prompt = prompt
            if system_instruction:
                full_prompt = f"{system_instruction}\n\n{full_prompt}"
            
            # Add schema guidance if provided
            if schema:
                schema_str = json.dumps(schema, indent=2)
                full_prompt += f"\n\nPlease return the response in the following JSON format:\n{schema_str}"
            
            response = model.generate_content(full_prompt)
            
            # Parse the JSON response
            content = response.text.strip()
            if content.startswith('```json'):
                content = content[7:content.rfind('```')].strip()
            elif content.startswith('```'):
                content = content[3:content.rfind('```')].strip()
                
            return json.loads(content)
        except Exception as e:
            logger.error(f"Error generating JSON with Gemini: {str(e)}")
            raise


def get_llm_service() -> Optional[LLMInterface]:
    """Factory function to get the appropriate LLM service based on environment configuration.
    
    Returns:
        An instance of the configured LLM service, or None if no API keys are available
        
    Raises:
        ValueError: If an unsupported LLM provider is configured
    """
    provider = (settings.llm_provider or os.getenv("LLM_PROVIDER", "")).lower()
    
    # Auto-detect provider if not explicitly set
    if not provider:
        openai_key = settings.openai_api_key or os.getenv("OPENAI_API_KEY")
        gemini_key = settings.gemini_api_key or os.getenv("GEMINI_API_KEY")
        
        if openai_key:
            provider = "openai"
        elif gemini_key:
            provider = "gemini"
        else:
            logger.warning("No LLM API keys found. LLM features will be unavailable.")
            return None
    
    try:
        if provider == "gemini":
            logger.info("Using Google Gemini as LLM provider")
            return GeminiService()
        elif provider == "openai":
            logger.info("Using OpenAI as LLM provider")
            return OpenAIService()
        else:
            raise ValueError(f"Unsupported LLM provider: {provider}. Use 'gemini' or 'openai'.")
    except ValueError as e:
        logger.error(f"Failed to initialize LLM service: {str(e)}")
        raise
    except Exception as e:
        logger.error(f"Unexpected error initializing LLM service: {str(e)}")
        raise ValueError(f"Failed to initialize LLM service: {str(e)}")