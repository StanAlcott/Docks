import React from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { ArrowRightIcon, PlayIcon, CubeIcon, UserGroupIcon, ShoppingBagIcon } from '@heroicons/react/24/outline';

export default function Home() {
  return (
    <>
      <Head>
        <title>Metaverse Blockchain Platform</title>
        <meta name="description" content="A decentralized platform for virtual worlds, digital assets, and social interaction" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href="/favicon.ico" />
      </Head>

      <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-cyan-50">
        {/* Hero Section */}
        <section className="relative overflow-hidden py-20 sm:py-32">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center">
              <h1 className="text-4xl sm:text-6xl font-bold text-gray-900 mb-6">
                Welcome to the
                <span className="bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent">
                  {' '}Metaverse
                </span>
              </h1>
              <p className="text-xl text-gray-600 max-w-3xl mx-auto mb-10">
                A decentralized platform for virtual worlds, digital assets, and social interaction. 
                Own, trade, and explore in a blockchain-powered metaverse.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Link href="/worlds" className="inline-flex items-center px-8 py-3 bg-primary-600 text-white font-semibold rounded-lg hover:bg-primary-700 transition-colors">
                  Explore Worlds
                  <ArrowRightIcon className="ml-2 h-5 w-5" />
                </Link>
                <Link href="/marketplace" className="inline-flex items-center px-8 py-3 border-2 border-primary-600 text-primary-600 font-semibold rounded-lg hover:bg-primary-50 transition-colors">
                  <PlayIcon className="mr-2 h-5 w-5" />
                  Watch Demo
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section className="py-20 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-16">
              <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-4">
                Platform Features
              </h2>
              <p className="text-lg text-gray-600 max-w-2xl mx-auto">
                Experience the future of digital interaction with our comprehensive metaverse platform
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="text-center p-6">
                <div className="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <CubeIcon className="h-8 w-8 text-purple-600" />
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2">Virtual Worlds</h3>
                <p className="text-gray-600">
                  Create and explore immersive 3D virtual worlds with realistic physics and stunning graphics
                </p>
              </div>

              <div className="text-center p-6">
                <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <ShoppingBagIcon className="h-8 w-8 text-blue-600" />
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2">NFT Marketplace</h3>
                <p className="text-gray-600">
                  Buy, sell, and trade digital assets including land, items, and characters as NFTs
                </p>
              </div>

              <div className="text-center p-6">
                <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <UserGroupIcon className="h-8 w-8 text-green-600" />
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2">Social Interaction</h3>
                <p className="text-gray-600">
                  Connect with other users through voice chat, messaging, and collaborative experiences
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Stats Section */}
        <section className="py-20 bg-gray-50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
              <div>
                <div className="text-3xl font-bold text-gray-900">10K+</div>
                <div className="text-gray-600">Active Users</div>
              </div>
              <div>
                <div className="text-3xl font-bold text-gray-900">50+</div>
                <div className="text-gray-600">Virtual Worlds</div>
              </div>
              <div>
                <div className="text-3xl font-bold text-gray-900">25K+</div>
                <div className="text-gray-600">NFTs Traded</div>
              </div>
              <div>
                <div className="text-3xl font-bold text-gray-900">$2M+</div>
                <div className="text-gray-600">Volume Traded</div>
              </div>
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="py-20 bg-primary-600">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">
              Ready to Enter the Metaverse?
            </h2>
            <p className="text-xl text-primary-100 mb-8 max-w-2xl mx-auto">
              Join thousands of users exploring virtual worlds and trading digital assets
            </p>
            <Link href="/auth/register" className="inline-flex items-center px-8 py-3 bg-white text-primary-600 font-semibold rounded-lg hover:bg-gray-50 transition-colors">
              Get Started
              <ArrowRightIcon className="ml-2 h-5 w-5" />
            </Link>
          </div>
        </section>
      </div>
    </>
  );
}
